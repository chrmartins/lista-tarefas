import { Test } from '@nestjs/testing';
import type { CanActivate, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { SessaoGuard } from '../src/auth/sessao.guard.js';
import { configureApp } from '../src/configure-app.js';

// Porta onde não há banco algum.
const DEAD_DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:1/lista_tarefas_test';

/** Com o banco fora a sessão não se lê: o guard de mentira deixa o pedido chegar à validação. */
const GUARD_COM_SESSAO: CanActivate = {
  canActivate(context) {
    context.switchToHttp().getRequest<{ sessao?: unknown }>().sessao = { id: 1, conta: { id: 1 }, renovada: false };
    return true;
  },
};

async function startApp({ guardReal = false } = {}): Promise<INestApplication> {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  if (!guardReal) builder.overrideProvider(SessaoGuard).useValue(GUARD_COM_SESSAO);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

describe('banco indisponível (TESTE-8)', () => {
  const originalUrl = process.env.DATABASE_URL;
  let app: INestApplication | undefined;

  afterEach(async () => {
    await app?.close();
    app = undefined;
    process.env.DATABASE_URL = originalUrl;
  });

  const SERVICE_UNAVAILABLE = { statusCode: 503, message: 'Banco de dados indisponível', error: 'Service Unavailable' };

  it('CA-7: GET, POST e PATCH dão 503, o app segue atendendo e entrada inválida continua 400', async () => {
    process.env.DATABASE_URL = DEAD_DATABASE_URL;
    app = await startApp();
    const server = app.getHttpServer();

    await request(server).get('/api/todos').expect(503).expect(SERVICE_UNAVAILABLE);
    await request(server).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(503).expect(SERVICE_UNAVAILABLE);
    await request(server).patch('/api/todos/1').send({ done: true }).expect(503).expect(SERVICE_UNAVAILABLE);
    // Também a próxima requisição, e a validação não toca o banco.
    await request(server).get('/api/todos').expect(503).expect(SERVICE_UNAVAILABLE);
    await request(server).post('/api/todos').send({ title: '' }).expect(400);
    await request(server).patch('/api/todos/abc').send({ done: true }).expect(400);
    await request(server).patch('/api/todos/1').send({ done: 'x' }).expect(400);
  });

  it('CA-8: com o banco fora, pedido com cookie dá 503 (não 401) e o cookie não é apagado', async () => {
    process.env.DATABASE_URL = DEAD_DATABASE_URL;
    app = await startApp({ guardReal: true });
    const server = app.getHttpServer();
    const cookie = `fluxo_sessao=${'a'.repeat(43)}`;

    for (const pedido of [
      request(server).get('/api/todos'),
      request(server).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }),
      request(server).get('/api/notes'),
      request(server).get('/api/kanban/boards'),
      request(server).get('/api/auth/eu'),
      request(server).post('/api/auth/sair'),
    ]) {
      const response = await pedido.set('Cookie', cookie).expect(503).expect(SERVICE_UNAVAILABLE);
      expect(response.headers['set-cookie']).toBeUndefined();
    }
  });

  it('CA-5: a busca com q válido dá 503 e com q inválido continua 400', async () => {
    process.env.DATABASE_URL = DEAD_DATABASE_URL;
    app = await startApp();
    const server = app.getHttpServer();

    await request(server).get('/api/todos/search').query({ q: 'abc' }).expect(503).expect(SERVICE_UNAVAILABLE);
    await request(server).get('/api/todos/search').query({ q: ' ' }).expect(400);
  });

  it('CA-4: DELETE com o banco fora responde 503 e id inválido continua 400', async () => {
    process.env.DATABASE_URL = DEAD_DATABASE_URL;
    app = await startApp();
    const server = app.getHttpServer();

    await request(server).delete('/api/todos/1').expect(503).expect(SERVICE_UNAVAILABLE);
    await request(server).delete('/api/todos/abc').expect(400);
  });

  it('CA-4: restore com o banco fora responde 503 e id inválido continua 400', async () => {
    process.env.DATABASE_URL = DEAD_DATABASE_URL;
    app = await startApp();
    const server = app.getHttpServer();

    await request(server).post('/api/todos/1/restore').expect(503).expect(SERVICE_UNAVAILABLE);
    await request(server).post('/api/todos/abc/restore').expect(400);
  });

  it('CA-8: /api/health dá 503 com status error e database unavailable', async () => {
    process.env.DATABASE_URL = DEAD_DATABASE_URL;
    app = await startApp();

    await request(app.getHttpServer()).get('/api/health').expect(503)
      .expect({ status: 'error', database: 'unavailable' });
  });

  it('CA-8: com o banco no ar, /api/health continua 200 { status: "ok" }', async () => {
    app = await startApp();

    await request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' });
  });

  it('CA-12: sem DATABASE_URL a inicialização falha com "DATABASE_URL não definida"', async () => {
    delete process.env.DATABASE_URL;

    await expect(startApp()).rejects.toThrow('DATABASE_URL não definida');
  });
});
