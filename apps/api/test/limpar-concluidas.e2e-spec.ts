import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { Todo } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { resetContas, resetTodos } from './support/db.js';

const DATA = '2026-03-10';

describe('limpar concluídas (TESTE-22)', () => {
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
  const conta = async (nome: string) => {
    const response = await request(server()).post('/api/auth/cadastro')
      .set('x-forwarded-for', `192.0.2.${++nextIp}`)
      .send({ nome, email: `${nome.toLowerCase()}@exemplo.com`, senha: 'segredo-123' })
      .expect(201);
    const cookie = [response.headers['set-cookie'] ?? []].flat()[0]!.split(';')[0]!;
    return {
      get: (url: string) => request(server()).get(url).set('Cookie', cookie),
      post: (url: string) => request(server()).post(url).set('Cookie', cookie),
      patch: (url: string) => request(server()).patch(url).set('Cookie', cookie),
    };
  };
  type Conta = Awaited<ReturnType<typeof conta>>;

  const criar = async (quem: Conta, title: string, done = false): Promise<Todo> => {
    const todo = (await quem.post('/api/todos').send({ title, plannedDate: DATA }).expect(201)).body as Todo;
    if (done) await quem.patch(`/api/todos/${todo.id}`).send({ done: true }).expect(200);
    return { ...todo, done };
  };
  const titulos = async (quem: Conta) => ((await quem.get('/api/todos').expect(200)).body as Todo[]).map((todo) => todo.title);

  it('CA-1: remove só as concluídas pedidas', async () => {
    const ana = await conta('Ana');
    const a = await criar(ana, 'a', true);
    const b = await criar(ana, 'b', true);
    const pendente = await criar(ana, 'pendente');
    await criar(ana, 'concluída fora do pedido', true);

    const response = await ana.post('/api/todos/clear-completed').send({ ids: [a.id, b.id, pendente.id] }).expect(200);

    expect(response.body).toEqual({ removed: [a, b] });
    expect(await titulos(ana)).toEqual(['pendente', 'concluída fora do pedido']);
    expect(await prisma.todo.count({ where: { id: { in: [a.id, b.id] }, deletedAt: { not: null } } })).toBe(2);
  });

  it('CA-2: ignora o que não é da conta, não existe ou foi reaberto', async () => {
    const ana = await conta('Ana');
    const bia = await conta('Bia');
    const alheia = await criar(bia, 'da Bia', true);
    const reaberta = await criar(ana, 'reaberta', true);
    await ana.patch(`/api/todos/${reaberta.id}`).send({ done: false }).expect(200);
    const valida = await criar(ana, 'válida', true);

    const response = await ana.post('/api/todos/clear-completed').send({ ids: [alheia.id, 999999, reaberta.id, valida.id, valida.id] }).expect(200);

    expect(response.body).toEqual({ removed: [valida] });
    expect(await titulos(bia)).toEqual(['da Bia']);
    expect(await titulos(ana)).toEqual(['reaberta']);
    const nenhuma = await ana.post('/api/todos/clear-completed').send({ ids: [alheia.id, 999999] }).expect(200);
    expect(nenhuma.body).toEqual({ removed: [] });
  });

  it('CA-3: recusa corpo inválido', async () => {
    const ana = await conta('Ana');
    const feita = await criar(ana, 'feita', true);
    const muitos = Array.from({ length: 501 }, (_, i) => feita.id + i);
    const corpos: unknown[] = [
      undefined, {}, { ids: [] }, { ids: muitos }, { ids: [1.5] }, { ids: [0] }, { ids: [-3] }, { ids: ['1'] },
      { ids: 7 }, { ids: [2147483648] }, { ids: [feita.id], extra: true },
    ];
    for (const corpo of corpos) {
      const pedido = ana.post('/api/todos/clear-completed');
      const response = await (corpo === undefined ? pedido : pedido.send(corpo as object));
      expect.soft({ corpo: JSON.stringify(corpo)?.slice(0, 40), status: response.status }).toEqual({ corpo: JSON.stringify(corpo)?.slice(0, 40), status: 400 });
    }
    expect(await titulos(ana)).toEqual(['feita']);
    const limite = Array.from({ length: 500 }, (_, i) => feita.id + i);
    await ana.post('/api/todos/clear-completed').send({ ids: limite }).expect(200);
    expect(await titulos(ana)).toEqual([]);
  });
});
