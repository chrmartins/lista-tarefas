import { createHash } from 'node:crypto';
import { inspect } from 'node:util';
import type { INestApplication, LoggerService } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { verify } from '@node-rs/argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { resetContas } from './support/db.js';

// Só para contar as chamadas: a verificação continua sendo a de verdade.
vi.mock('@node-rs/argon2', async (importOriginal) => {
  const original = await importOriginal<typeof import('@node-rs/argon2')>();
  return { ...original, verify: vi.fn(original.verify) };
});

const SENHA = 'segredo-bem-secreto-123';
const DIA = 24 * 60 * 60 * 1000;
const MINUTO = 60 * 1000;
const AGORA = new Date('2026-03-10T12:00:00.000Z');
const WRONG = { statusCode: 401, message: 'E-mail ou senha incorretos', error: 'Unauthorized' };
const TAKEN = { statusCode: 409, message: 'Já existe uma conta com esse e-mail', error: 'Conflict' };
const TOO_MANY = { statusCode: 429, message: 'Muitas tentativas. Tente de novo em alguns minutos.', error: 'Too Many Requests' };

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const setCookies = (response: request.Response): string[] => [response.headers['set-cookie'] ?? []].flat();
const tokenDe = (response: request.Response) => /^fluxo_sessao=([^;]*)/.exec(setCookies(response)[0] ?? '')?.[1] ?? '';
const emailDe = (tamanho: number) => {
  const dominio = ['b'.repeat(63), 'c'.repeat(63), 'd'.repeat(63), 'com'].join('.');
  return `${'a'.repeat(tamanho - dominio.length - 1)}@${dominio}`;
};

describe('/api/auth', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let logs: string[];
  let nextIp = 0;

  beforeEach(async () => {
    await resetContas();
    logs = [];
    const collect = (...args: unknown[]) => { logs.push(inspect(args, { depth: 10 })); };
    const logger: LoggerService = { log: collect, error: collect, warn: collect, debug: collect, verbose: collect, fatal: collect };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).setLogger(logger).compile();
    app = moduleRef.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    vi.mocked(verify).mockClear();
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await app.close();
  });

  const server = () => app.getHttpServer();
  /** Cada chamada vem de um IP novo, a não ser que o teste fixe um. */
  const newIp = () => `198.51.${Math.floor(++nextIp / 250)}.${nextIp % 250}`;
  const signUp = (body: object = {}, ip = newIp()) => request(server()).post('/api/auth/cadastro')
    .set('x-forwarded-for', ip).send({ nome: 'Ana', email: 'ana@exemplo.com', senha: SENHA, ...body });
  const signIn = (body: object = {}, ip = newIp()) => request(server()).post('/api/auth/entrar')
    .set('x-forwarded-for', ip).send({ email: 'ana@exemplo.com', senha: SENHA, ...body });
  const wrong = (body: object = {}, ip = newIp()) => signIn({ senha: 'senha-errada', ...body }, ip);
  const me = (token?: string) => {
    const pending = request(server()).get('/api/auth/eu');
    return token === undefined ? pending : pending.set('Cookie', `fluxo_sessao=${token}`);
  };
  const signOut = (token?: string) => {
    const pending = request(server()).post('/api/auth/sair');
    return token === undefined ? pending : pending.set('Cookie', `fluxo_sessao=${token}`);
  };
  const account = async () => tokenDe(await signUp().expect(201));
  const sessions = () => prisma.session.findMany({ orderBy: { id: 'asc' } });
  const clock = (date: Date) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(date);
  };
  const expectCleared = (response: request.Response) => {
    expect(setCookies(response)).toHaveLength(1);
    expect(setCookies(response)[0]).toMatch(/^fluxo_sessao=;.*Path=\/;.*Expires=Thu, 01 Jan 1970/);
  };

  it('CA-1: cadastro grava nome e e-mail normalizados, gratisAte 30 dias depois e a senha só como hash argon2id', async () => {
    const response = await signUp({ nome: '  Ana Souza  ', email: '  Ana.Souza@Exemplo.COM ' }).expect(201);
    const [user] = await prisma.user.findMany();
    expect(response.body).toEqual({
      id: user!.id, nome: 'Ana Souza', email: 'ana.souza@exemplo.com', gratisAte: user!.gratisAte.toISOString(),
      situacao: 'gratis', assinaturaAte: null, isento: false,
    });
    expect(user).toMatchObject({ nome: 'Ana Souza', email: 'ana.souza@exemplo.com' });
    expect(user!.gratisAte.getTime() - user!.createdAt.getTime()).toBe(30 * DIA);
    expect(Math.abs(user!.createdAt.getTime() - Date.now())).toBeLessThan(10_000);
    expect(user!.senhaHash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await verify(user!.senhaHash, SENHA)).toBe(true);
    expect(JSON.stringify(user)).not.toContain(SENHA);
  });

  it('CA-2: cadastro e login definem o cookie HttpOnly, Lax, de 30 dias, e o banco guarda só o hash do token', async () => {
    const created = await signUp().expect(201);
    const logged = await signIn().expect(200);
    for (const response of [created, logged]) {
      const [cookie] = setCookies(response);
      expect(cookie).toContain('; Max-Age=2592000;');
      expect(cookie).toContain('; Path=/;');
      expect(cookie).toContain('; HttpOnly');
      expect(cookie).toContain('; SameSite=Lax');
      expect(cookie).not.toContain('Secure');
      expect(tokenDe(response)).toMatch(/^[A-Za-z0-9_-]{43}$/);
    }
    const stored = await sessions();
    expect(stored.map((session) => session.tokenHash)).toEqual([sha256(tokenDe(created)), sha256(tokenDe(logged))]);
    const everything = JSON.stringify(stored);
    expect(everything).not.toContain(tokenDe(created));
    expect(everything).not.toContain(tokenDe(logged));
    for (const session of stored) expect(session.expiresAt.getTime() - session.lastUsedAt.getTime()).toBe(30 * DIA);
  });

  it('CA-2: em produção o cookie de cadastro e de login leva Secure', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(setCookies(await signUp().expect(201))[0]).toContain('; Secure');
    expect(setCookies(await signIn().expect(200))[0]).toContain('; Secure');
  });

  it('CA-2: cadastro e login só aceitam application/json: formulário de outro site não cria conta nem sessão', async () => {
    await account();
    const ip = '203.0.113.20';
    const fields = { nome: 'Intrusa', email: 'intrusa@exemplo.com', senha: SENHA };
    const post = (route: string) => request(server()).post(`/api/auth/${route}`).set('x-forwarded-for', ip);
    const forms = (route: string, body: typeof fields): [string, request.Test][] => [
      ['urlencoded', post(route).type('form').send(body)],
      ['multipart', post(route).field('nome', body.nome).field('email', body.email).field('senha', body.senha)],
      ['text/plain', post(route).set('content-type', 'text/plain').send(JSON.stringify(body))],
      ['sem tipo', post(route)],
    ];
    const refused = { statusCode: 415, message: 'Envie o pedido como application/json', error: 'Unsupported Media Type' };
    // Mais pedidos do que o limite: os recusados não podem contar como tentativa.
    for (let round = 0; round < 4; round++) {
      const requests = [
        ...forms('cadastro', { ...fields, email: `intrusa${round}@exemplo.com` }),
        ...forms('entrar', { ...fields, email: 'ana@exemplo.com' }),
      ];
      for (const [type, pending] of requests) {
        const response = await pending;
        expect.soft(response.body, type).toEqual(refused);
        expect.soft(setCookies(response), type).toEqual([]);
      }
    }
    expect.soft(await prisma.user.count()).toBe(1);
    expect.soft(await prisma.session.count()).toBe(1);
    // Com o charset, que o navegador costuma acrescentar, continua valendo.
    const accepted = await post('entrar').set('content-type', 'Application/JSON; charset=utf-8')
      .send(JSON.stringify({ email: 'ana@exemplo.com', senha: SENHA }));
    expect(accepted.status).toBe(200);
  });

  it('CA-3: recusa cada campo inválido com a mensagem do primeiro, sem criar conta', async () => {
    const cases: [object, string][] = [
      [{ nome: '   ' }, 'Informe seu nome'],
      [{ nome: undefined }, 'Informe seu nome'],
      [{ nome: 'a\u0000b' }, 'Informe seu nome'],
      [{ nome: 'a'.repeat(61) }, 'O nome pode ter no máximo 60 caracteres'],
      [{ email: 'ana@' }, 'E-mail inválido'],
      [{ email: 5 }, 'E-mail inválido'],
      [{ email: emailDe(255) }, 'E-mail inválido'],
      [{ senha: '1234567' }, 'A senha precisa ter pelo menos 8 caracteres'],
      [{ senha: 'a'.repeat(129) }, 'A senha pode ter no máximo 128 caracteres'],
      [{ nome: '', email: 'x', senha: '1' }, 'Informe seu nome'],
      [{ email: 'x', senha: '1' }, 'E-mail inválido'],
    ];
    for (const [body, message] of cases) {
      const response = await signUp(body).expect(400);
      expect(response.body, JSON.stringify(body)).toEqual({ statusCode: 400, message, error: 'Bad Request' });
      expect(setCookies(response)).toEqual([]);
    }
    expect(await prisma.user.count()).toBe(0);
  });

  it('CA-3: aceita os limites exatos de nome, e-mail e senha', async () => {
    await signUp({ nome: 'a', email: 'um@exemplo.com', senha: '12345678' }).expect(201);
    await signUp({ nome: 'a'.repeat(60), email: emailDe(254), senha: 'a'.repeat(128) }).expect(201);
  });

  it('CA-4: e-mail já usado, com outra caixa ou espaços, recebe 409 e não cria outra conta', async () => {
    await signUp().expect(201);
    for (const email of ['ana@exemplo.com', 'ANA@Exemplo.COM', '  ana@exemplo.com  ']) {
      const response = await signUp({ email, nome: 'Outra' }).expect(409);
      expect(response.body).toEqual(TAKEN);
      expect(setCookies(response)).toEqual([]);
    }
    expect(await prisma.user.count()).toBe(1);
    expect(await prisma.session.count()).toBe(1);
  });

  it('CA-4: dois cadastros simultâneos com o mesmo e-mail criam uma conta só', async () => {
    const responses = await Promise.all([signUp(), signUp({ email: 'ANA@exemplo.com' })]);
    expect(responses.map((response) => response.status).sort((a, b) => a - b)).toEqual([201, 409]);
    expect(responses.find((response) => response.status === 409)!.body).toEqual(TAKEN);
    expect(await prisma.user.count()).toBe(1);
  });

  it('CA-5: entra com o e-mail em qualquer caixa, ganha sessão nova e o eu devolve a conta', async () => {
    const created = await signUp().expect(201);
    const logged = await signIn({ email: '  ANA@EXEMPLO.COM ' }).expect(200);
    expect(logged.body).toEqual(created.body);
    expect(tokenDe(logged)).not.toBe(tokenDe(created));
    expect(await prisma.session.count()).toBe(2);
    const current = await me(tokenDe(logged)).expect(200);
    expect(current.body).toEqual(created.body);
    expect(Object.keys(current.body as object).sort()).toEqual(['assinaturaAte', 'email', 'gratisAte', 'id', 'isento', 'nome', 'situacao']);
  });

  it('CA-6: e-mail inexistente, senha errada e corpo sem os campos dão o mesmo 401, sempre verificando a senha', async () => {
    await account();
    const bodies = [{ email: 'ninguem@exemplo.com' }, { senha: 'senha-errada' }, { email: undefined, senha: undefined }];
    for (const [index, body] of bodies.entries()) {
      const response = await signIn(body).expect(401);
      expect(response.body, JSON.stringify(body)).toEqual(WRONG);
      expect(setCookies(response)).toEqual([]);
      expect(verify, JSON.stringify(body)).toHaveBeenCalledTimes(index + 1);
    }
    // Sem conta, verifica um hash argon2id falso com o mesmo custo.
    expect(vi.mocked(verify).mock.calls[0]![0]).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  });

  it('CA-7: nenhuma resposta nem log traz a senha ou o hash, mesmo quando dá erro', async () => {
    const responses = [await signUp().expect(201)];
    const token = tokenDe(responses[0]!);
    const { senhaHash } = (await prisma.user.findFirst())!;
    responses.push(
      await signIn().expect(200),
      await me(token).expect(200),
      await signUp().expect(409),
      await signUp({ nome: '' }).expect(400),
      await signIn({ email: 'ninguem@exemplo.com' }).expect(401),
    );
    // Corpo que não é JSON: a mensagem do parser citaria o texto recebido.
    const malformed = await request(server()).post('/api/auth/entrar').set('content-type', 'application/json')
      .send(`{"senha": ${SENHA}`).expect(400);
    responses.push(malformed);
    // Erro inesperado no banco: o Nest registra no log.
    await prisma.$executeRawUnsafe(`CREATE FUNCTION recusa_conta() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'recusado'; END $$ LANGUAGE plpgsql`);
    try {
      await prisma.$executeRawUnsafe(`CREATE TRIGGER recusa_conta BEFORE INSERT ON "User" FOR EACH ROW EXECUTE FUNCTION recusa_conta()`);
      responses.push(await signUp({ email: 'outra@exemplo.com' }).expect(500));
    } finally {
      await prisma.$executeRawUnsafe('DROP FUNCTION recusa_conta() CASCADE');
    }
    expect(logs.join('\n')).toContain('recusado');
    const output = [...responses.map((response) => response.text + JSON.stringify(response.headers)), ...logs].join('\n');
    expect(output).not.toContain(SENHA.slice(0, 7));
    expect(output).not.toContain('$argon2');
    expect(output).not.toContain(senhaHash);
  });

  it('CA-7: as respostas trazem os cabeçalhos do helmet, e as de auth, Cache-Control: no-store', async () => {
    const token = await account();
    const auth = [
      await signIn().expect(200), await wrong().expect(401), await me(token).expect(200), await me().expect(401),
      await signOut(token).expect(204),
    ];
    const health = await request(server()).get('/api/health').expect(200);
    for (const response of [...auth, health]) {
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['content-security-policy']).toContain("default-src 'self'");
      expect(response.headers['strict-transport-security']).toContain('max-age=');
      expect(response.headers['x-powered-by']).toBeUndefined();
    }
    for (const response of auth) expect(response.headers['cache-control']).toBe('no-store');
    expect(health.headers['cache-control']).toBeUndefined();
  });

  it('CA-8: sem cookie ou com token inventado, o eu dá 401 e manda apagar o cookie', async () => {
    await account();
    for (const response of [await me().expect(401), await me('inventado').expect(401)]) expectCleared(response);
  });

  it('CA-8: sessão vencida dá 401, apaga o cookie e sai do banco; na validade exata já venceu', async () => {
    clock(AGORA);
    const token = await account();
    vi.setSystemTime(new Date(AGORA.getTime() + 30 * DIA));
    expectCleared(await me(token).expect(401));
    expect(await prisma.session.count()).toBe(0);
  });

  it('CA-8: as outras sessões vencidas são apagadas no próximo login e no próximo cadastro', async () => {
    clock(AGORA);
    const token = await account();
    await signIn().expect(200);
    vi.setSystemTime(new Date(AGORA.getTime() + 31 * DIA));
    const logged = await signIn().expect(200);
    expect((await sessions()).map((session) => session.tokenHash)).toEqual([sha256(tokenDe(logged))]);
    expect(tokenDe(logged)).not.toBe(token);

    vi.setSystemTime(new Date(AGORA.getTime() + 62 * DIA));
    const other = await signUp({ email: 'outra@exemplo.com' }).expect(201);
    expect((await sessions()).map((session) => session.tokenHash)).toEqual([sha256(tokenDe(other))]);
  });

  it('CA-9: sessão usada há mais de 1 hora renova o último uso, a validade e o cookie; antes disso, nada muda', async () => {
    clock(AGORA);
    const token = await account();
    const [before] = await sessions();

    vi.setSystemTime(new Date(AGORA.getTime() + 60 * MINUTO));
    const early = await me(token).expect(200);
    expect(setCookies(early)).toEqual([]);
    expect(await sessions()).toEqual([before]);

    const later = new Date(AGORA.getTime() + 61 * MINUTO);
    vi.setSystemTime(later);
    const renewed = await me(token).expect(200);
    expect(tokenDe(renewed)).toBe(token);
    expect(setCookies(renewed)[0]).toContain('; Max-Age=2592000;');
    const [after] = await sessions();
    expect(after!.lastUsedAt).toEqual(later);
    expect(after!.expiresAt).toEqual(new Date(later.getTime() + 30 * DIA));
  });

  it('CA-10: sair apaga a sessão e o cookie, e o mesmo token passa a dar 401', async () => {
    const token = await account();
    const other = tokenDe(await signIn().expect(200));
    const response = await signOut(token).expect(204);
    expectCleared(response);
    expect((await sessions()).map((session) => session.tokenHash)).toEqual([sha256(other)]);
    await me(token).expect(401);
    await signOut(token).expect(401);
    await me(other).expect(200);
  });

  it('CA-10: sem sessão, sair responde 401', async () => {
    await account();
    expectCleared(await signOut().expect(401));
    expect(await prisma.session.count()).toBe(1);
  });

  it('CA-11: depois de 10 erros no mesmo e-mail, até a senha certa dá 429, de qualquer IP e caixa', async () => {
    await account();
    await signUp({ email: 'bia@exemplo.com' }).expect(201);
    for (let i = 0; i < 10; i++) await wrong({ email: i % 2 ? 'ANA@exemplo.com' : ' ana@exemplo.com ' }).expect(401);
    const blocked = await signIn().expect(429);
    expect(blocked.body).toEqual(TOO_MANY);
    expect(setCookies(blocked)).toEqual([]);
    await signIn({ email: 'bia@exemplo.com' }).expect(200);
  });

  it('CA-11: depois de 10 erros do mesmo IP, até a senha certa dá 429; outro IP entra', async () => {
    await account();
    for (let i = 0; i < 10; i++) await wrong({ email: `x${i}@exemplo.com` }, '203.0.113.1').expect(401);
    expect((await signIn({}, '203.0.113.1').expect(429)).body).toEqual(TOO_MANY);
    await signIn({}, '203.0.113.2').expect(200);
  });

  it('CA-11: o bloqueio dura 15 minutos desde a primeira tentativa, sem as recusadas estenderem', async () => {
    clock(AGORA);
    await account();
    await wrong().expect(401);
    vi.setSystemTime(new Date(AGORA.getTime() + 10 * MINUTO));
    for (let i = 0; i < 9; i++) await wrong().expect(401);
    vi.setSystemTime(new Date(AGORA.getTime() + 14 * MINUTO));
    for (let i = 0; i < 3; i++) await wrong().expect(429);
    vi.setSystemTime(new Date(AGORA.getTime() + 15 * MINUTO - 1));
    await signIn().expect(429);
    vi.setSystemTime(new Date(AGORA.getTime() + 15 * MINUTO));
    await signIn().expect(200);
  });

  it('CA-11: login certo zera a contagem do e-mail', async () => {
    await account();
    for (let i = 0; i < 9; i++) await wrong().expect(401);
    await signIn().expect(200);
    for (let i = 0; i < 9; i++) await wrong().expect(401);
    await signIn().expect(200);
  });

  it('CA-11: login certo não conta nem zera a contagem do IP', async () => {
    await account();
    const ip = '203.0.113.3';
    for (let i = 0; i < 9; i++) await wrong({ email: `x${i}@exemplo.com` }, ip).expect(401);
    await signIn({}, ip).expect(200);
    await wrong({ email: 'x9@exemplo.com' }, ip).expect(401);
    await signIn({}, ip).expect(429);
  });

  it('CA-11: pedidos em paralelo não passam do limite', async () => {
    await account();
    const responses = await Promise.all(Array.from({ length: 15 }, () => wrong()));
    const statuses = responses.map((response) => response.status).sort((a, b) => a - b);
    expect(statuses).toEqual([...Array(10).fill(401), ...Array(5).fill(429)]);
  });

  it('CA-11: falha do banco não conta como tentativa errada', async () => {
    await account();
    const spy = vi.spyOn(prisma.user, 'findUnique').mockRejectedValue(Object.assign(new Error('fora'), { code: 'ECONNREFUSED' }));
    for (let i = 0; i < 12; i++) await signIn({}, '203.0.113.4').expect(503);
    spy.mockRestore();
    await signIn({}, '203.0.113.4').expect(200);
  });

  it('CA-11: o cadastro aceita 10 tentativas válidas por IP em 1 hora (contas e e-mails já usados)', async () => {
    clock(AGORA);
    const ip = '203.0.113.5';
    for (let i = 0; i < 12; i++) await signUp({ nome: '' }, ip).expect(400);
    for (let i = 0; i < 5; i++) await signUp({ email: `c${i}@exemplo.com` }, ip).expect(201);
    for (let i = 0; i < 5; i++) await signUp({ email: 'c0@exemplo.com' }, ip).expect(409);
    expect((await signUp({ email: 'nova@exemplo.com' }, ip).expect(429)).body).toEqual(TOO_MANY);
    await signUp({ email: 'outro-ip@exemplo.com' }, '203.0.113.6').expect(201);
    vi.setSystemTime(new Date(AGORA.getTime() + 60 * MINUTO - 1));
    await signUp({ email: 'nova@exemplo.com' }, ip).expect(429);
    expect(await prisma.user.count()).toBe(6);
    vi.setSystemTime(new Date(AGORA.getTime() + 60 * MINUTO));
    await signUp({ email: 'nova@exemplo.com' }, ip).expect(201);
  });

  it('CA-12: mudar o começo do X-Forwarded-For não escapa do 429', async () => {
    for (let i = 0; i < 10; i++) await wrong({ email: `x${i}@exemplo.com` }, `10.9.0.${i}, 203.0.113.8`).expect(401);
    await wrong({ email: 'x10@exemplo.com' }, '10.9.0.99, 203.0.113.8').expect(429);
    for (let i = 0; i < 10; i++) await signUp({ email: `c${i}@exemplo.com` }, `10.8.0.${i}, 203.0.113.9`).expect(201);
    await signUp({ email: 'c10@exemplo.com' }, '10.8.0.99, 203.0.113.9').expect(429);
  });

  it('CA-12: pedidos com o mesmo começo e finais diferentes contam separados', async () => {
    for (let i = 0; i < 12; i++) await wrong({ email: `x${i}@exemplo.com` }, `203.0.113.10, 10.7.0.${i}`).expect(401);
    for (let i = 0; i < 12; i++) await signUp({ email: `c${i}@exemplo.com` }, `203.0.113.10, 10.6.0.${i}`).expect(201);
  });
});
