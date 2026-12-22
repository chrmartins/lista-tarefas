import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { Conta, KanbanBoard, KanbanProject, Note, Todo } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { resetContas } from './support/db.js';

const DIA = 24 * 60 * 60 * 1000;
const AGORA = new Date('2026-03-10T12:00:00.000Z');
const DATA = '2026-03-10';
const BLOQUEADA = { statusCode: 402, message: 'Assine para voltar a editar', error: 'Payment Required' };

type Metodo = 'get' | 'post' | 'patch' | 'delete';
/** `POST /api/todos/:id` (a rota registrada) e o pedido concreto que a exercita. */
type Escritas = Record<string, [url: string, body?: object]>;

describe('modo leitura (TESTE-21)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let nextIp = 0;

  beforeEach(async () => {
    // O relógio parado vale para o cadastro, a sessão e o guard.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(AGORA);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    // CASCADE: leva junto tarefas, recados e projetos (com raias e cartões).
    await resetContas();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await app.close();
  });

  const server = () => app.getHttpServer();
  /** Conta própria do teste, no grátis; `ajustar` é o SQL direto que a tira dele. */
  const conta = async (extra: object = {}, nome = 'Ana') => {
    const email = `${nome.toLowerCase()}@exemplo.com`;
    const response = await request(server()).post('/api/auth/cadastro')
      .set('x-forwarded-for', `192.0.2.${++nextIp}`)
      .send({ nome, email, senha: 'segredo-123', ...extra })
      .expect(201);
    const cookie = [response.headers['set-cookie'] ?? []].flat()[0]!.split(';')[0]!;
    const { id } = response.body as Conta;
    const enviar = (metodo: Metodo, url: string, body?: object) => {
      const pedido = request(server())[metodo](url).set('Cookie', cookie);
      return body ? pedido.send(body) : pedido;
    };
    const ajustar = (data: object) => prisma.user.update({ where: { id }, data });
    const eu = async () => (await enviar('get', '/api/auth/eu').expect(200)).body as Conta;
    return { id, email, criada: response.body as Conta, enviar, ajustar, eu };
  };
  type Quem = Awaited<ReturnType<typeof conta>>;

  const vencer = (quem: Quem) => quem.ajustar({ gratisAte: new Date(AGORA.getTime() - DIA) });
  const tarefa = (quem: Quem, title: string) => quem.enviar('post', '/api/todos', { title, plannedDate: DATA });

  /** Uma de cada coisa (e uma excluída de cada tipo restaurável), criadas ainda no grátis. */
  const semear = async (quem: Quem) => {
    const todo = (await tarefa(quem, 'ativa').expect(201)).body as Todo;
    const todoConcluida = (await tarefa(quem, 'concluída').expect(201)).body as Todo;
    await quem.enviar('patch', `/api/todos/${todoConcluida.id}`, { done: true }).expect(200);
    const todoExcluida = (await tarefa(quem, 'excluída').expect(201)).body as Todo;
    await quem.enviar('delete', `/api/todos/${todoExcluida.id}`).expect(204);
    const recado = async (text: string) => (await quem.enviar('post', '/api/notes', { text, x: 1, y: 1 }).expect(201)).body as Note;
    const note = await recado('recado');
    const noteExcluida = await recado('recado excluído');
    await quem.enviar('delete', `/api/notes/${noteExcluida.id}`).expect(204);
    const projeto = (await quem.enviar('post', '/api/kanban/boards', { name: 'Projeto' }).expect(201)).body as KanbanProject;
    const quadro = (await quem.enviar('get', `/api/kanban/boards/${projeto.id}`).expect(200)).body as KanbanBoard;
    const [primeira, segunda] = quadro.lanes;
    const card = (await quem.enviar('post', `/api/kanban/lanes/${primeira!.id}/cards`, { title: 'cartão' }).expect(201)).body as { id: number };
    return { todo, todoConcluida, todoExcluida, note, noteExcluida, projeto, primeira: primeira!, segunda: segunda!, card };
  };

  /** Cada escrita com um pedido válido: sem o guard, todas mudariam o banco. */
  const escritas = (d: Awaited<ReturnType<typeof semear>>): Escritas => ({
    'POST /api/todos': ['/api/todos', { title: 'nova', plannedDate: DATA }],
    'PATCH /api/todos/:id': [`/api/todos/${d.todo.id}`, { done: true }],
    'POST /api/todos/:id/restore': [`/api/todos/${d.todoExcluida.id}/restore`],
    'DELETE /api/todos/:id': [`/api/todos/${d.todo.id}`],
    'POST /api/todos/clear-completed': ['/api/todos/clear-completed', { ids: [d.todoConcluida.id] }],
    'POST /api/notes': ['/api/notes', { text: 'novo', x: 1, y: 1 }],
    'PATCH /api/notes/:id': [`/api/notes/${d.note.id}`, { text: 'mudado' }],
    'POST /api/notes/:id/move': [`/api/notes/${d.note.id}/move`, { position: 0 }],
    'POST /api/notes/:id/restore': [`/api/notes/${d.noteExcluida.id}/restore`],
    'DELETE /api/notes/:id': [`/api/notes/${d.note.id}`],
    'POST /api/kanban/boards': ['/api/kanban/boards', { name: 'Outro' }],
    'PATCH /api/kanban/boards/:id': [`/api/kanban/boards/${d.projeto.id}`, { name: 'Renomeado' }],
    'POST /api/kanban/boards/:boardId/lanes': [`/api/kanban/boards/${d.projeto.id}/lanes`, { name: 'Nova raia' }],
    'PATCH /api/kanban/lanes/:id': [`/api/kanban/lanes/${d.primeira.id}`, { name: 'Renomeada' }],
    'POST /api/kanban/lanes/:id/move': [`/api/kanban/lanes/${d.primeira.id}/move`, { position: 1 }],
    'POST /api/kanban/lanes/:laneId/cards': [`/api/kanban/lanes/${d.primeira.id}/cards`, { title: 'outro cartão' }],
    'PATCH /api/kanban/cards/:id': [`/api/kanban/cards/${d.card.id}`, { title: 'mudado' }],
    'POST /api/kanban/cards/:id/move': [`/api/kanban/cards/${d.card.id}/move`, { laneId: d.segunda.id, position: 0 }],
    'DELETE /api/kanban/cards/:id': [`/api/kanban/cards/${d.card.id}`],
    'DELETE /api/kanban/lanes/:id': [`/api/kanban/lanes/${d.segunda.id}`],
    'DELETE /api/kanban/boards/:id': [`/api/kanban/boards/${d.projeto.id}`],
  });

  const banco = async () => ({
    todos: await prisma.todo.findMany({ orderBy: { id: 'asc' } }),
    notes: await prisma.note.findMany({ orderBy: { id: 'asc' } }),
    boards: await prisma.board.findMany({ orderBy: { id: 'asc' } }),
    lanes: await prisma.lane.findMany({ orderBy: { id: 'asc' } }),
    cards: await prisma.card.findMany({ orderBy: { id: 'asc' } }),
  });

  const rotasDeEscrita = () => {
    const { stack } = (app.getHttpAdapter().getInstance() as {
      router: { stack: { route?: { path: string; methods: Record<string, boolean> } }[] };
    }).router;
    return stack
      .flatMap(({ route }) => (route ? Object.keys(route.methods).map((method) => `${method.toUpperCase()} ${route.path}`) : []))
      .filter((rota) => !rota.startsWith('GET ') && !rota.includes(' /api/auth/') && !rota.includes(' /api/assinatura/') && !rota.includes(' /api/stripe/'));
  };

  it('CA-5: cadastro, entrar e eu trazem a situação e ignoram isento e situacao mandados no corpo', async () => {
    const forjado = { isento: true, situacao: 'ativa', assinaturaAte: '2030-01-01T00:00:00.000Z' };
    const ana = await conta(forjado);
    const gratisAte = new Date(AGORA.getTime() + 30 * DIA).toISOString();
    const esperada = { id: ana.id, nome: 'Ana', email: ana.email, gratisAte, situacao: 'gratis', assinaturaAte: null, isento: false };
    expect(ana.criada).toEqual(esperada);
    expect(await prisma.user.findUnique({ where: { id: ana.id } })).toMatchObject({ isento: false, assinaturaAte: null });

    const entrar = async () => (await request(server()).post('/api/auth/entrar').set('x-forwarded-for', '192.0.2.250')
      .send({ email: ana.email, senha: 'segredo-123', ...forjado }).expect(200)).body as Conta;
    expect(await entrar()).toEqual(esperada);
    expect(await ana.eu()).toEqual(esperada);

    const assinaturaAte = new Date(AGORA.getTime() + DIA);
    await ana.ajustar({ assinaturaStatus: 'active', assinaturaAte, assinaturaCancelada: true });
    const assinante = { ...esperada, situacao: 'cancelando', assinaturaAte: assinaturaAte.toISOString() };
    expect(await entrar()).toEqual(assinante);
    expect(await ana.eu()).toEqual(assinante);
  });

  it('CA-6: em leitura, toda rota de escrita registrada responde 402 e nada muda no banco', async () => {
    const ana = await conta();
    const pedidos = escritas(await semear(ana));
    // Rota de escrita nova precisa entrar na lista, senão o laço deixaria de prová-la.
    expect(Object.keys(pedidos).sort()).toEqual(rotasDeEscrita().sort());
    await vencer(ana);
    const antes = await banco();

    for (const [rota, [url, body]] of Object.entries(pedidos)) {
      const response = await ana.enviar(rota.split(' ')[0]!.toLowerCase() as Metodo, url, body);
      expect.soft({ rota, status: response.status, body: response.body as unknown }).toEqual({ rota, status: 402, body: BLOQUEADA });
    }
    expect(await banco()).toEqual(antes);
  });

  it('CA-4: modo leitura barra a limpeza das concluídas', async () => {
    const ana = await conta();
    const { todoConcluida } = await semear(ana);
    await vencer(ana);
    const antes = await banco();

    const response = await ana.enviar('post', '/api/todos/clear-completed', { ids: [todoConcluida.id] });

    expect({ status: response.status, body: response.body as unknown }).toEqual({ status: 402, body: BLOQUEADA });
    expect(await banco()).toEqual(antes);
  });

  it('CA-7: em leitura, as leituras, o eu e o sair respondem normalmente', async () => {
    const ana = await conta();
    const d = await semear(ana);
    const leituras = [
      '/api/todos', `/api/todos?from=${DATA}&to=${DATA}`, '/api/todos/search?q=ativa', '/api/notes',
      '/api/kanban/boards', `/api/kanban/boards/${d.projeto.id}`,
    ];
    const ler = async () => {
      const corpos: unknown[] = [];
      for (const url of leituras) corpos.push((await ana.enviar('get', url).expect(200)).body);
      return corpos;
    };
    const antes = await ler();
    await vencer(ana);

    expect(await ler()).toEqual(antes);
    expect((await ana.eu()).situacao).toBe('leitura');
    await ana.enviar('post', '/api/auth/sair').expect(204);
    await ana.enviar('get', '/api/auth/eu').expect(401);
  });

  it('CA-4: conta isenta escreve com o grátis vencido e sem assinatura, e vem como ativa', async () => {
    const ana = await conta();
    await vencer(ana);
    await tarefa(ana, 'barrada').expect(402);
    await ana.ajustar({ isento: true });

    expect(await ana.eu()).toMatchObject({ situacao: 'ativa', isento: true, assinaturaAte: null });
    await tarefa(ana, 'liberada').expect(201);
  });

  it.each<[string, object]>([
    ['gratis', {}],
    ['ativa', { gratisAte: new Date(AGORA.getTime() - DIA), assinaturaStatus: 'active' }],
    ['pendente', { gratisAte: new Date(AGORA.getTime() - DIA), assinaturaStatus: 'past_due' }],
    ['cancelando', {
      gratisAte: new Date(AGORA.getTime() - DIA), assinaturaStatus: 'active',
      assinaturaCancelada: true, assinaturaAte: new Date(AGORA.getTime() + DIA),
    }],
  ])('CA-8: conta %s escreve', async (situacao, dados) => {
    const ana = await conta();
    await ana.ajustar(dados);
    expect((await ana.eu()).situacao).toBe(situacao);
    await tarefa(ana, 'escrita').expect(201);
  });

  it('CA-8: a cancelando passa a receber 402 quando assinaturaAte passa, sem nada mudar no banco', async () => {
    const ana = await conta();
    const assinaturaAte = new Date(AGORA.getTime() + DIA);
    await ana.ajustar({ gratisAte: new Date(AGORA.getTime() - DIA), assinaturaStatus: 'active', assinaturaCancelada: true, assinaturaAte });

    vi.setSystemTime(new Date(assinaturaAte.getTime() - 1));
    await tarefa(ana, 'no último instante').expect(201);
    vi.setSystemTime(assinaturaAte);
    await tarefa(ana, 'tarde demais').expect(402).expect(BLOQUEADA);
    expect((await ana.eu()).situacao).toBe('leitura');
  });
});
