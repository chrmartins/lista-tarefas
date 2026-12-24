import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { NO_SESSION_MESSAGE, type Todo, type TodoSearchResponse } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { resetContas, resetTodos } from './support/db.js';

const DATA = '2026-03-10';
const NAO_ENCONTRADA = { statusCode: 404, message: 'Tarefa não encontrada', error: 'Not Found' };
const PUBLICAS = ['GET /api/health', 'POST /api/auth/cadastro', 'POST /api/auth/entrar',
  'POST /api/auth/esqueci-senha', 'POST /api/auth/redefinir-senha', 'POST /api/stripe/webhook'];

interface Conta {
  id: number;
  cookie: string;
}

describe('tarefas por conta (TESTE-20)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let nextIp = 0;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await resetContas();
    await resetTodos();
  });

  afterEach(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();
  const signUp = (nome: string) => request(server()).post('/api/auth/cadastro')
    .set('x-forwarded-for', `192.0.2.${++nextIp}`)
    .send({ nome, email: `${nome.toLowerCase()}@exemplo.com`, senha: 'segredo-123' });
  const conta = async (nome: string): Promise<Conta> => {
    const response = await signUp(nome).expect(201);
    const cookie = [response.headers['set-cookie'] ?? []].flat()[0]!.split(';')[0]!;
    return { id: (response.body as { id: number }).id, cookie };
  };
  const como = ({ cookie }: Conta) => ({
    get: (url: string) => request(server()).get(url).set('Cookie', cookie),
    post: (url: string) => request(server()).post(url).set('Cookie', cookie),
    patch: (url: string) => request(server()).patch(url).set('Cookie', cookie),
    delete: (url: string) => request(server()).delete(url).set('Cookie', cookie),
  });
  const criar = async (quem: Conta, title: string, extra: object = {}) =>
    (await como(quem).post('/api/todos').send({ title, plannedDate: DATA, ...extra }).expect(201)).body as Todo;
  const listar = async (quem: Conta, query: object = {}) =>
    (await como(quem).get('/api/todos').query(query).expect(200)).body as Todo[];
  const buscar = async (quem: Conta, q: string) =>
    (await como(quem).get('/api/todos/search').query({ q }).expect(200)).body as TodoSearchResponse;
  const linhas = () => prisma.todo.findMany({ orderBy: { id: 'asc' } });
  const donos = async () => (await linhas()).map((todo) => todo.userId);
  /** Tarefas como as que existiam antes das contas: uma ativa e uma excluída. */
  const criarSemDono = () => prisma.todo.createMany({
    data: [
      { title: 'antiga', plannedDate: new Date(DATA) },
      { title: 'antiga excluída', plannedDate: new Date(DATA), deletedAt: new Date() },
    ],
  });

  it('CA-1: toda rota registrada responde 401 sem sessão válida, menos health, cadastro, entrar, esqueci-senha, redefinir-senha e o webhook da Stripe', async () => {
    const stack = (app.getHttpAdapter().getInstance() as {
      router: { stack: { route?: { path: string; methods: Record<string, boolean> } }[] };
    }).router.stack;
    const rotas = stack.flatMap(({ route }) =>
      route ? Object.keys(route.methods).map((method) => ({ method, path: route.path })) : []);
    const nomes = rotas.map(({ method, path }) => `${method.toUpperCase()} ${path}`);
    // A lista precisa enxergar as rotas de verdade, senão o laço não prova nada.
    expect(nomes).toEqual(expect.arrayContaining([
      ...PUBLICAS, 'GET /api/todos', 'GET /api/todos/search', 'DELETE /api/todos/:id', 'GET /api/notes', 'GET /api/kanban/boards',
    ]));

    const semSessao: Record<string, string | undefined> = { 'sem cookie': undefined, 'cookie inventado': `fluxo_sessao=${'a'.repeat(43)}` };
    for (const [caso, cookie] of Object.entries(semSessao)) {
      const livres: string[] = [];
      for (const { method, path } of rotas) {
        const nome = `${method.toUpperCase()} ${path}`;
        let pedido = request(server())[method as 'get' | 'post' | 'patch' | 'delete'](path.replace(/:\w+/g, '1'));
        if (cookie) pedido = pedido.set('Cookie', cookie);
        const response = await pedido.set('Content-Type', 'application/json').send('{}');
        if ((response.body as { message?: unknown }).message === NO_SESSION_MESSAGE) {
          expect(response.status, `${caso}: ${nome}`).toBe(401);
        } else livres.push(nome);
      }
      expect(livres.sort(), caso).toEqual([...PUBLICAS].sort());
    }
  });

  it('CA-2: cada conta lista (tudo ou por intervalo) e cria só as próprias, mesmo com o userId da outra no corpo', async () => {
    const a = await conta('Ana');
    const b = await conta('Bia');
    const deA = await criar(a, 'da Ana', { userId: b.id });
    const deB = await criar(b, 'da Bia', { userId: a.id });

    expect(await listar(a)).toEqual([deA]);
    expect(await listar(b)).toEqual([deB]);
    expect(await listar(a, { from: DATA, to: DATA })).toEqual([deA]);
    expect(await listar(b, { from: DATA, to: DATA })).toEqual([deB]);
    expect(await donos()).toEqual([a.id, b.id]);
  });

  it('CA-3: os itens e o total da busca contam só as tarefas da conta', async () => {
    const a = await conta('Ana');
    const b = await conta('Bia');
    const deA = await criar(a, 'comprar pão');
    await criar(b, 'comprar pão');
    await criar(b, 'comprar pão');

    expect(await buscar(a, 'pão')).toEqual({ items: [deA], total: 1 });
    expect((await buscar(b, 'pão')).total).toBe(2);
  });

  it('CA-4: editar, excluir ou restaurar a tarefa de outra conta dá o 404 de um id inexistente e não muda nada', async () => {
    const a = await conta('Ana');
    const b = await conta('Bia');
    const ativa = await criar(b, 'ativa da Bia');
    const excluida = await criar(b, 'excluída da Bia');
    await como(b).delete(`/api/todos/${excluida.id}`).expect(204);
    const antes = await linhas();

    for (const id of [ativa.id, excluida.id, 999_999]) {
      await como(a).patch(`/api/todos/${id}`).send({ done: true }).expect(404).expect(NAO_ENCONTRADA);
      await como(a).patch(`/api/todos/${id}`).send({ title: 'invadida' }).expect(404).expect(NAO_ENCONTRADA);
      await como(a).delete(`/api/todos/${id}`).expect(404).expect(NAO_ENCONTRADA);
      await como(a).post(`/api/todos/${id}/restore`).expect(404).expect(NAO_ENCONTRADA);
    }
    expect(await linhas()).toEqual(antes);
  });

  it('CA-5: conta nova num banco que já tem dono recebe a lista vazia', async () => {
    await criar(await conta('Ana'), 'da Ana');
    const b = await conta('Bia');

    expect(await listar(b)).toEqual([]);
    expect(await buscar(b, 'Ana')).toEqual({ items: [], total: 0 });
  });

  it('CA-6: a primeira conta herda as tarefas sem dono, também as excluídas, e a seguinte não herda', async () => {
    await criarSemDono();
    const a = await conta('Ana');
    expect(await donos()).toEqual([a.id, a.id]);

    // Uma sobra sem dono depois da primeira conta também não passa à segunda.
    await prisma.todo.create({ data: { title: 'sobra', plannedDate: new Date(DATA) } });
    const b = await conta('Bia');
    expect(await donos()).toEqual([a.id, a.id, null]);
    expect(await listar(b)).toEqual([]);
    expect((await listar(a)).map((todo) => todo.title)).toEqual(['antiga']);
  });

  it.each([
    ['ao gravar a sessão', 'INSERT ON "Session"'],
    ['ao herdar', 'UPDATE ON "Todo"'],
  ])('CA-6: cadastro que falha %s não cria a conta nem herda nada', async (_quando, evento) => {
    await criarSemDono();
    await prisma.$executeRawUnsafe(`CREATE FUNCTION falha_de_teste() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'falha de teste'; END $$`);
    try {
      await prisma.$executeRawUnsafe(`CREATE TRIGGER falha_de_teste BEFORE ${evento} FOR EACH ROW EXECUTE FUNCTION falha_de_teste()`);
      await signUp('Ana').expect(500);
    } finally {
      await prisma.$executeRawUnsafe(`DROP FUNCTION falha_de_teste() CASCADE`);
    }

    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.session.count()).toBe(0);
    expect(await donos()).toEqual([null, null]);
  });

  it('CA-6: com dois primeiros cadastros ao mesmo tempo, só a conta mais antiga herda', async () => {
    await criarSemDono();
    // Segura o primeiro cadastro dentro da transação enquanto o segundo passa por ele.
    await prisma.$executeRawUnsafe(`CREATE FUNCTION demora_de_teste() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."email" = 'ana@exemplo.com' THEN PERFORM pg_sleep(1); END IF; RETURN NEW; END $$`);
    try {
      await prisma.$executeRawUnsafe(`CREATE TRIGGER demora_de_teste AFTER INSERT ON "User" FOR EACH ROW EXECUTE FUNCTION demora_de_teste()`);
      const primeiro = signUp('Ana').then((response) => response.status);
      await vi.waitFor(async () => {
        const [sono] = await prisma.$queryRaw<{ total: bigint }[]>`SELECT count(*) AS total FROM pg_stat_activity WHERE datname = current_database() AND wait_event = 'PgSleep'`;
        expect(Number(sono!.total)).toBe(1);
      }, { timeout: 5000, interval: 20 });
      const segundo = signUp('Bia').then((response) => response.status);
      expect(await Promise.all([primeiro, segundo])).toEqual([201, 201]);
    } finally {
      await prisma.$executeRawUnsafe(`DROP FUNCTION demora_de_teste() CASCADE`);
    }

    const [ana, bia] = await prisma.user.findMany({ orderBy: { id: 'asc' } });
    expect([ana!.email, bia!.email]).toEqual(['ana@exemplo.com', 'bia@exemplo.com']);
    expect(await donos()).toEqual([ana!.id, ana!.id]);
  });
});
