import { createHash } from 'node:crypto';
import { inspect } from 'node:util';
import type { INestApplication, LoggerService } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { EmailGateway } from '../src/email/email.gateway.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { EmailFalso } from './support/email-falso.js';
import { resetContas } from './support/db.js';

const SENHA = 'segredo-bem-secreto-123';
const NOVA = 'outra-senha-bem-nova-456';
const APP_URL = 'https://fluxo.exemplo.com';
const HORA = 60 * 60 * 1000;
const DIA = 24 * HORA;
const LINK_INVALIDO = { statusCode: 400, message: 'Este link não vale mais. Peça um novo.', error: 'Bad Request' };
const TOO_MANY = { statusCode: 429, message: 'Muitas tentativas. Tente de novo em alguns minutos.', error: 'Too Many Requests' };

const sha256 = (valor: string) => createHash('sha256').update(valor).digest('hex');

describe('recuperação de senha (TESTE-24)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let email: EmailFalso;
  let logs: string[];
  let nextIp = 0;

  beforeEach(async () => {
    await resetContas();
    vi.stubEnv('APP_URL', APP_URL);
    logs = [];
    email = new EmailFalso();
    const collect = (...args: unknown[]) => { logs.push(inspect(args, { depth: 10 })); };
    const logger: LoggerService = { log: collect, error: collect, warn: collect, debug: collect, verbose: collect, fatal: collect };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmailGateway).useValue(email).setLogger(logger).compile();
    app = moduleRef.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });

  const server = () => app.getHttpServer();
  const newIp = () => `203.0.${Math.floor(++nextIp / 250)}.${nextIp % 250}`;
  const signUp = (body: object = {}) => request(server()).post('/api/auth/cadastro')
    .set('x-forwarded-for', newIp()).send({ nome: 'Ana', email: 'ana@exemplo.com', senha: SENHA, ...body });
  const signIn = (body: object = {}) => request(server()).post('/api/auth/entrar')
    .set('x-forwarded-for', newIp()).send({ email: 'ana@exemplo.com', senha: SENHA, ...body });
  const pedir = (body: object = { email: 'ana@exemplo.com' }, ip = newIp()) => request(server())
    .post('/api/auth/esqueci-senha').set('x-forwarded-for', ip).send(body);
  const redefinir = (body: object) => request(server()).post('/api/auth/redefinir-senha').send(body);
  const eu = (cookie: string) => request(server()).get('/api/auth/eu').set('Cookie', cookie);
  const cookieDe = (response: request.Response) => [response.headers['set-cookie'] ?? []].flat()[0]!.split(';')[0]!;
  /** O token que foi para o e-mail (o único lugar onde ele existe em claro). */
  const tokenDoUltimoEmail = () => new URL(/https?:\/\/\S+/.exec(email.enviados.at(-1)!.texto)![0]).searchParams.get('token')!;

  it('CA-1: com e-mail cadastrado ou não a resposta é a mesma, e só o cadastrado recebe e-mail', async () => {
    await signUp();
    const existente = await pedir({ email: 'ana@exemplo.com' });
    const inexistente = await pedir({ email: 'ninguem@exemplo.com' });
    expect(existente.status).toBe(204);
    expect(inexistente.status).toBe(204);
    expect(inexistente.body).toEqual(existente.body);
    expect(inexistente.text).toBe(existente.text);
    expect(email.enviados.map((e) => e.para)).toEqual(['ana@exemplo.com']);
    expect((await pedir({ email: 'ANA@Exemplo.com ' })).status).toBe(204);
    expect(email.enviados).toHaveLength(2);
    expect((await pedir({ email: 'sem-arroba' })).status).toBe(400);
  });

  it('CA-2: o e-mail leva o link com o token e a validade; no banco só existe o hash', async () => {
    await signUp({ nome: '<b>Ana</b>' });
    await pedir();
    const [enviado] = email.enviados;
    expect(enviado!.assunto).toBe('Crie uma nova senha no Fluxo');
    const token = tokenDoUltimoEmail();
    expect(enviado!.texto).toContain(`${APP_URL}/redefinir-senha?token=${token}`);
    expect(enviado!.html).toContain(`href="${APP_URL}/redefinir-senha?token=${token}"`);
    expect(enviado!.texto).toContain('1 hora');
    expect(enviado!.html).not.toContain('<b>');
    const linhas = await prisma.passwordResetToken.findMany();
    expect(linhas).toHaveLength(1);
    expect(linhas[0]!.tokenHash).toBe(sha256(token));
    expect(JSON.stringify(linhas)).not.toContain(token);
    expect(linhas[0]!.expiresAt.getTime() - Date.now()).toBeGreaterThan(HORA - 60_000);
    expect(linhas[0]!.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(HORA);
  });

  it('CA-3: o segundo pedido invalida o primeiro link', async () => {
    await signUp();
    await pedir();
    const primeiro = tokenDoUltimoEmail();
    await pedir();
    const segundo = tokenDoUltimoEmail();
    expect(segundo).not.toBe(primeiro);
    expect(await prisma.passwordResetToken.count()).toBe(1);
    const velho = await redefinir({ token: primeiro, senha: NOVA });
    expect(velho.status).toBe(400);
    expect(velho.body).toEqual(LINK_INVALIDO);
    expect((await redefinir({ token: segundo, senha: NOVA })).status).toBe(204);
  });

  it('CA-4: token vencido, desconhecido, já usado ou ausente é recusado com a mesma mensagem', async () => {
    await signUp();
    await pedir();
    const vencido = tokenDoUltimoEmail();
    await prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    // Vencido de verdade (a linha ainda existe), antes de um novo pedido apagá-la.
    expect(await prisma.passwordResetToken.count()).toBe(1);
    expect(await redefinir({ token: vencido, senha: NOVA })).toMatchObject({ status: 400, body: LINK_INVALIDO });
    expect(await signIn({ senha: SENHA })).toMatchObject({ status: 200 });
    await pedir();
    const usado = tokenDoUltimoEmail();
    expect((await redefinir({ token: usado, senha: NOVA })).status).toBe(204);
    const recusas = await Promise.all([
      redefinir({ token: vencido, senha: NOVA }),
      redefinir({ token: 'nao-existe', senha: NOVA }),
      redefinir({ token: usado, senha: NOVA }),
      redefinir({ senha: NOVA }),
      redefinir({ token: '', senha: NOVA }),
    ]);
    for (const resposta of recusas) {
      expect(resposta.status).toBe(400);
      expect(resposta.body).toEqual(LINK_INVALIDO);
    }
  });

  it('CA-5: redefinir troca a senha, queima o token e encerra só as sessões da conta', async () => {
    const cadastro = await signUp();
    const cookieAntigo = cookieDe(cadastro);
    const outra = cookieDe(await signUp({ nome: 'Bia', email: 'bia@exemplo.com' }));
    expect((await eu(cookieAntigo)).status).toBe(200);
    await pedir();
    const token = tokenDoUltimoEmail();
    expect((await redefinir({ token, senha: NOVA })).status).toBe(204);
    expect((await signIn({ senha: SENHA })).status).toBe(401);
    expect((await signIn({ senha: NOVA })).status).toBe(200);
    expect((await redefinir({ token, senha: NOVA })).status).toBe(400);
    expect((await eu(cookieAntigo)).status).toBe(401);
    expect((await eu(outra)).status).toBe(200);
    expect(await prisma.passwordResetToken.count()).toBe(0);
  });

  it('CA-6: senha fora da regra é recusada sem gastar o token', async () => {
    await signUp();
    await pedir();
    const token = tokenDoUltimoEmail();
    const curta = await redefinir({ token, senha: 'curta' });
    const longa = await redefinir({ token, senha: 'a'.repeat(129) });
    expect(curta.status).toBe(400);
    expect(curta.body.message).toBe('A senha precisa ter pelo menos 8 caracteres');
    expect(longa.status).toBe(400);
    expect(longa.body.message).toBe('A senha pode ter no máximo 128 caracteres');
    expect((await redefinir({ token, senha: NOVA })).status).toBe(204);
  });

  it('CA-7: passar do limite por e-mail ou por IP responde 429 e nenhum e-mail novo sai', async () => {
    await signUp();
    for (let i = 0; i < 10; i += 1) expect((await pedir({ email: 'ana@exemplo.com' })).status).toBe(204);
    const enviadosAntes = email.enviados.length;
    const porEmail = await pedir({ email: 'ana@exemplo.com' });
    expect(porEmail.status).toBe(429);
    expect(porEmail.body).toEqual(TOO_MANY);
    for (let i = 0; i < 10; i += 1) expect((await pedir({ email: `x${i}@exemplo.com` }, '198.18.0.1')).status).toBe(204);
    const porIp = await pedir({ email: 'ana2@exemplo.com' }, '198.18.0.1');
    expect(porIp.status).toBe(429);
    expect(porIp.body).toEqual(TOO_MANY);
    expect(email.enviados).toHaveLength(enviadosAntes);
  });

  it('CA-8: se o envio falha a resposta é a mesma, e o aviso não leva o token nem o endereço', async () => {
    await signUp();
    email.resultado = { enviado: false, motivo: 'falha' };
    const resposta = await pedir();
    expect(resposta.status).toBe(204);
    await vi.waitFor(() => expect(logs.join('\n')).toContain('não enviado (falha)'));
    const token = tokenDoUltimoEmail();
    const todos = logs.join('\n');
    expect(todos).not.toContain(token);
    expect(todos).not.toContain('ana@exemplo.com');
    expect(todos).not.toContain(APP_URL);
  });

  it('CA-8: sem APP_URL o pedido responde igual, não envia e avisa sem segredo', async () => {
    await signUp();
    vi.stubEnv('APP_URL', '');
    expect((await pedir()).status).toBe(204);
    expect(email.enviados).toHaveLength(0);
    expect(logs.join('\n')).toContain('APP_URL');
  });

  it('CA-9: conta em modo leitura pede e redefine sem estar logada', async () => {
    await signUp();
    await prisma.user.updateMany({ data: { gratisAte: new Date(Date.now() - DIA) } });
    expect((await pedir()).status).toBe(204);
    expect((await redefinir({ token: tokenDoUltimoEmail(), senha: NOVA })).status).toBe(204);
    expect((await signIn({ senha: NOVA })).status).toBe(200);
  });
});
