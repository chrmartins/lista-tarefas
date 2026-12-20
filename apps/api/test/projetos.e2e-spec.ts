import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { KanbanBoard, KanbanProject } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { iniciarComSessao } from './support/auth.js';
import { resetKanban } from './support/db.js';

const NAME_ERROR = { statusCode: 400, message: 'name é obrigatório e deve ter de 1 a 50 caracteres', error: 'Bad Request' };
const TAKEN = { statusCode: 409, message: 'Já existe um projeto com esse nome', error: 'Conflict' };
const NOT_FOUND = { statusCode: 404, message: 'Projeto não encontrado', error: 'Not Found' };

describe('/api/kanban/boards (projetos)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeEach(async () => {
    await resetKanban();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await iniciarComSessao(app);
    prisma = app.get(PrismaService);
  });

  afterEach(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();
  const list = async () => (await request(server()).get('/api/kanban/boards').expect(200)).body as KanbanProject[];
  const create = async (name: string) => (await request(server()).post('/api/kanban/boards').send({ name }).expect(201)).body as KanbanProject;
  const boardOf = async (id: number) => (await request(server()).get(`/api/kanban/boards/${id}`).expect(200)).body as KanbanBoard;
  const addCards = async (boardId: number, laneIndex: number, count: number) => {
    const lanes = await prisma.lane.findMany({ where: { boardId }, orderBy: { position: 'asc' } });
    for (let position = 0; position < count; position += 1) {
      await prisma.card.create({ data: { laneId: lanes[laneIndex]!.id, title: `c${position}`, position } });
    }
  };

  it('CA-1: lista os projetos por ordem de criação com as contagens de cada um, sem misturá-los', async () => {
    const b = await create('Bravo');
    const a = await create('Alfa');
    const c = await create('Charlie');
    // Datas de criação invertidas em relação ao id, para provar que a ordem é a de createdAt.
    await prisma.board.update({ where: { id: b.id }, data: { createdAt: new Date('2026-01-03T00:00:00Z') } });
    await prisma.board.update({ where: { id: a.id }, data: { createdAt: new Date('2026-01-01T00:00:00Z') } });
    await prisma.board.update({ where: { id: c.id }, data: { createdAt: new Date('2026-01-02T00:00:00Z') } });
    await addCards(a.id, 0, 2);
    await addCards(a.id, 2, 1);
    await addCards(c.id, 1, 4);
    await prisma.lane.create({ data: { boardId: c.id, name: 'Extra', position: 3 } });
    expect(await list()).toEqual([
      { id: a.id, name: 'Alfa', laneCount: 3, cardCount: 3 },
      { id: c.id, name: 'Charlie', laneCount: 4, cardCount: 4 },
      { id: b.id, name: 'Bravo', laneCount: 3, cardCount: 0 },
    ]);
  });

  it('CA-1: com a mesma data de criação, desempata pelo id', async () => {
    const first = await create('Um');
    const second = await create('Dois');
    const same = new Date('2026-02-02T00:00:00Z');
    await prisma.board.updateMany({ data: { createdAt: same } });
    expect((await list()).map((p) => p.id)).toEqual([first.id, second.id]);
  });

  it('CA-2: cria o projeto com o nome aparado, 3 raias e quadro A fazer, Fazendo, Feito', async () => {
    const res = await request(server()).post('/api/kanban/boards').send({ name: '  Viagem  ' }).expect(201);
    expect(res.body).toEqual({ id: expect.any(Number), name: 'Viagem', laneCount: 3, cardCount: 0 });
    const board = await boardOf(res.body.id);
    expect(board.lanes.map((lane) => lane.name)).toEqual(['A fazer', 'Fazendo', 'Feito']);
    expect(board.lanes.every((lane) => lane.cards.length === 0)).toBe(true);
    expect(await list()).toEqual([res.body]);
  });

  it('CA-3: nome vazio, só espaços, com 51 caracteres ou NUL é recusado ao criar e ao renomear, sem mudar o banco', async () => {
    const project = await create('Base');
    const bad: unknown[] = ['', '   ', 'a'.repeat(51), 'a\u0000b', 5, undefined];
    for (const name of bad) {
      const body = name === undefined ? {} : { name };
      expect((await request(server()).post('/api/kanban/boards').send(body).expect(400)).body, JSON.stringify(name)).toEqual(NAME_ERROR);
      expect((await request(server()).patch(`/api/kanban/boards/${project.id}`).send(body).expect(400)).body, JSON.stringify(name)).toEqual(NAME_ERROR);
    }
    expect(await list()).toEqual([project]);
    expect(await prisma.lane.count()).toBe(3);
    // 50 caracteres ainda vale.
    await request(server()).post('/api/kanban/boards').send({ name: 'a'.repeat(50) }).expect(201);
  });

  it('CA-4: nome repetido (outra caixa, espaços nas pontas) é 409 ao criar e ao renomear, sem mudar nada', async () => {
    await create('Viagem');
    const other = await create('Casa');
    expect((await request(server()).post('/api/kanban/boards').send({ name: ' viagem ' }).expect(409)).body).toEqual(TAKEN);
    expect((await request(server()).patch(`/api/kanban/boards/${other.id}`).send({ name: ' VIAGEM ' }).expect(409)).body).toEqual(TAKEN);
    expect((await list()).map((p) => p.name)).toEqual(['Viagem', 'Casa']);
    expect(await prisma.board.count()).toBe(2);
  });

  it('CA-4: renomear o projeto para o próprio nome com outra caixa é permitido', async () => {
    const project = await create('Viagem');
    const res = await request(server()).patch(`/api/kanban/boards/${project.id}`).send({ name: 'VIAGEM' }).expect(200);
    expect(res.body.name).toBe('VIAGEM');
  });

  it('CA-4: % e _ no nome não casam com outro nome por curinga', async () => {
    await create('Viagem');
    await create('Casa 2');
    await request(server()).post('/api/kanban/boards').send({ name: '%' }).expect(201);
    await request(server()).post('/api/kanban/boards').send({ name: 'V_agem' }).expect(201);
    await request(server()).post('/api/kanban/boards').send({ name: 'Casa _' }).expect(201);
    await request(server()).post('/api/kanban/boards').send({ name: 'V%' }).expect(201);
    // Repetição exata de nome com curinga ainda é recusada.
    await request(server()).post('/api/kanban/boards').send({ name: 'v_AGEM' }).expect(409);
  });

  it('CA-4: dois POSTs simultâneos do mesmo nome criam um só projeto', async () => {
    const results = await Promise.all([
      request(server()).post('/api/kanban/boards').send({ name: 'Corrida' }),
      request(server()).post('/api/kanban/boards').send({ name: 'corrida' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await prisma.board.count()).toBe(1);
  });

  it('CA-5: renomear devolve o KanbanProject com o nome aparado e a lista mostra o nome novo', async () => {
    const project = await create('Antigo');
    await addCards(project.id, 0, 2);
    const res = await request(server()).patch(`/api/kanban/boards/${project.id}`).send({ name: '  Novo  ' }).expect(200);
    expect(res.body).toEqual({ id: project.id, name: 'Novo', laneCount: 3, cardCount: 2 });
    expect(await list()).toEqual([res.body]);
  });

  it('CA-6: excluir apaga projeto, raias e cartões e deixa o outro projeto intacto', async () => {
    const doomed = await create('Apagar');
    const keep = await create('Ficar');
    await addCards(doomed.id, 0, 2);
    await addCards(doomed.id, 1, 1);
    await addCards(keep.id, 0, 1);
    await request(server()).delete(`/api/kanban/boards/${doomed.id}`).expect(204);
    expect(await prisma.board.findUnique({ where: { id: doomed.id } })).toBeNull();
    expect(await prisma.lane.count({ where: { boardId: doomed.id } })).toBe(0);
    expect(await prisma.card.count()).toBe(1);
    expect(await list()).toEqual([{ id: keep.id, name: 'Ficar', laneCount: 3, cardCount: 1 }]);
  });

  it('CA-7: id inexistente ou já excluído dá 404 ao ler, renomear, excluir e criar raia', async () => {
    const project = await create('Some');
    await request(server()).delete(`/api/kanban/boards/${project.id}`).expect(204);
    for (const id of [project.id, 999999, 2147483648, 99999999999999999999]) {
      expect((await request(server()).get(`/api/kanban/boards/${id}`).expect(404)).body, `get ${id}`).toEqual(NOT_FOUND);
      expect((await request(server()).patch(`/api/kanban/boards/${id}`).send({ name: 'x' }).expect(404)).body, `patch ${id}`).toEqual(NOT_FOUND);
      expect((await request(server()).delete(`/api/kanban/boards/${id}`).expect(404)).body, `delete ${id}`).toEqual(NOT_FOUND);
      expect((await request(server()).post(`/api/kanban/boards/${id}/lanes`).send({ name: 'x' }).expect(404)).body, `lane ${id}`).toEqual(NOT_FOUND);
    }
  });

  it('CA-7: id que não é inteiro positivo dá 400', async () => {
    for (const id of ['0', 'abc', '-1', '1.5']) {
      await request(server()).get(`/api/kanban/boards/${id}`).expect(400);
      await request(server()).patch(`/api/kanban/boards/${id}`).send({ name: 'x' }).expect(400);
      await request(server()).delete(`/api/kanban/boards/${id}`).expect(400);
      await request(server()).post(`/api/kanban/boards/${id}/lanes`).send({ name: 'x' }).expect(400);
    }
  });

  it('CA-8: o quadro traz só as raias e os cartões do projeto', async () => {
    const a = await create('A');
    const b = await create('B');
    await addCards(a.id, 0, 2);
    await addCards(b.id, 2, 1);
    const boardA = await boardOf(a.id);
    const boardB = await boardOf(b.id);
    expect(boardA.lanes.map((lane) => lane.cards.length)).toEqual([2, 0, 0]);
    expect(boardB.lanes.map((lane) => lane.cards.length)).toEqual([0, 0, 1]);
    const laneIds = new Set([...boardA.lanes, ...boardB.lanes].map((lane) => lane.id));
    expect(laneIds.size).toBe(6);
  });

  it('CA-8: a raia criada entra no fim do projeto e o limite de 10 conta por projeto', async () => {
    const a = await create('A');
    const b = await create('B');
    for (let i = 3; i < 10; i += 1) await request(server()).post(`/api/kanban/boards/${a.id}/lanes`).send({ name: `R${i}` }).expect(201);
    const boardA = await boardOf(a.id);
    expect(boardA.lanes).toHaveLength(10);
    expect(boardA.lanes.at(-1)!.name).toBe('R9');
    const full = await request(server()).post(`/api/kanban/boards/${a.id}/lanes`).send({ name: 'Onze' }).expect(409);
    expect(full.body.message).toBe('o quadro aceita no máximo 10 raias');
    const created = await request(server()).post(`/api/kanban/boards/${b.id}/lanes`).send({ name: 'Nova' }).expect(201);
    expect(created.body).toEqual({ id: expect.any(Number), name: 'Nova' });
    expect((await boardOf(b.id)).lanes.map((lane) => lane.name)).toEqual(['A fazer', 'Fazendo', 'Feito', 'Nova']);
  });

  it('CA-9: mover cartão para raia de outro projeto dá 400 e o cartão não sai do lugar', async () => {
    const a = await create('A');
    const b = await create('B');
    await addCards(a.id, 0, 2);
    const card = await prisma.card.findFirstOrThrow({ orderBy: { position: 'asc' } });
    const laneB = await prisma.lane.findFirstOrThrow({ where: { boardId: b.id } });
    const res = await request(server()).post(`/api/kanban/cards/${card.id}/move`).send({ laneId: laneB.id, position: 0 }).expect(400);
    expect(res.body.message).toBe('laneId deve ser um inteiro positivo e position um inteiro dentro das posições da raia');
    expect(await prisma.card.findUniqueOrThrow({ where: { id: card.id } })).toEqual(card);
    expect(await prisma.card.count({ where: { laneId: laneB.id } })).toBe(0);
  });

  it('CA-9: apagar raia com moveCardsTo de outro projeto dá 400 e nada muda', async () => {
    const a = await create('A');
    const b = await create('B');
    await addCards(a.id, 0, 2);
    const laneA = await prisma.lane.findFirstOrThrow({ where: { boardId: a.id }, orderBy: { position: 'asc' } });
    const laneB = await prisma.lane.findFirstOrThrow({ where: { boardId: b.id } });
    const res = await request(server()).delete(`/api/kanban/lanes/${laneA.id}?moveCardsTo=${laneB.id}`).expect(400);
    expect(res.body.message).toBe('moveCardsTo deve ser um inteiro positivo, de outra raia');
    expect(await prisma.lane.count({ where: { boardId: a.id } })).toBe(3);
    expect(await prisma.card.count({ where: { laneId: laneA.id } })).toBe(2);
    expect(await prisma.card.count({ where: { laneId: laneB.id } })).toBe(0);
  });

  it('CA-9: mover raia e criar cartão agem no projeto da própria raia', async () => {
    const a = await create('A');
    const b = await create('B');
    const lanesB = await prisma.lane.findMany({ where: { boardId: b.id }, orderBy: { position: 'asc' } });
    const res = await request(server()).post(`/api/kanban/lanes/${lanesB[2]!.id}/move`).send({ position: 0 }).expect(200);
    expect((res.body as KanbanBoard).lanes.map((lane) => lane.name)).toEqual(['Feito', 'A fazer', 'Fazendo']);
    expect((await boardOf(a.id)).lanes.map((lane) => lane.name)).toEqual(['A fazer', 'Fazendo', 'Feito']);
  });

  it('CA-11: sem projetos a lista vem vazia e continua vazia depois de consultada', async () => {
    expect(await list()).toEqual([]);
    expect(await list()).toEqual([]);
    expect(await prisma.board.count()).toBe(0);
  });
});
