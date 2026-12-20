import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { KanbanBoard, KanbanCardSummary } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { iniciarComSessao } from './support/auth.js';
import { resetKanban } from './support/db.js';

const TITLE_ERROR = { statusCode: 400, message: 'title é obrigatório e deve ter de 1 a 200 caracteres', error: 'Bad Request' };
const DESCRIPTION_ERROR = { statusCode: 400, message: 'description deve ser texto de até 50.000 caracteres', error: 'Bad Request' };

describe('/api/kanban (cartões)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let boardId: number;

  beforeEach(async () => {
    await resetKanban();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await iniciarComSessao(app);
    prisma = app.get(PrismaService);
    boardId = ((await request(app.getHttpServer()).post('/api/kanban/boards').send({ name: 'Projeto' }).expect(201)).body as { id: number }).id;
  });

  afterEach(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();
  const board = async () => (await request(server()).get(`/api/kanban/boards/${boardId}`).expect(200)).body as KanbanBoard;
  const lanes = async () => (await board()).lanes;
  const titlesOf = async (laneId: number) => (await lanes()).find((lane) => lane.id === laneId)!.cards.map((card) => card.title);
  const addCard = async (laneId: number, title: string) =>
    (await request(server()).post(`/api/kanban/lanes/${laneId}/cards`).send({ title }).expect(201)).body as KanbanCardSummary;
  const fill = async (laneId: number, titles: string[]) => {
    const cards: KanbanCardSummary[] = [];
    for (const title of titles) cards.push(await addCard(laneId, title));
    return cards;
  };
  const move = (id: number, laneId: number, position: number) => request(server()).post(`/api/kanban/cards/${id}/move`).send({ laneId, position });
  /** Posições gravadas no banco para a raia, em ordem de posição. */
  const positionsOf = async (laneId: number) => (await prisma.card.findMany({ where: { laneId }, orderBy: { position: 'asc' }, select: { position: true } })).map((card) => card.position);
  const dense = (count: number) => Array.from({ length: count }, (_, index) => index);

  it('CA-1: cria no fim da raia com título aparado, descrição aparada e 201; descrição vazia some', async () => {
    const [a] = await lanes();
    const first = await request(server()).post(`/api/kanban/lanes/${a!.id}/cards`).send({ title: '  Primeiro  ', description: '  detalhes ' }).expect(201);
    expect(first.body).toEqual({ id: expect.any(Number), laneId: a!.id, title: 'Primeiro', description: 'detalhes' });
    const second = await request(server()).post(`/api/kanban/lanes/${a!.id}/cards`).send({ title: 'Segundo', description: '   ' }).expect(201);
    expect(second.body).toEqual({ id: expect.any(Number), laneId: a!.id, title: 'Segundo' });
    await request(server()).post(`/api/kanban/lanes/${a!.id}/cards`).send({ title: 'Terceiro' }).expect(201)
      .expect((res) => expect(res.body).toEqual({ id: expect.any(Number), laneId: a!.id, title: 'Terceiro' }));
    const cards = (await lanes())[0]!.cards;
    expect(cards.map((card) => card.title)).toEqual(['Primeiro', 'Segundo', 'Terceiro']);
    expect(cards[0]).toMatchObject({ id: first.body.id, description: 'detalhes' });
    expect(cards[1]).not.toHaveProperty('description');
    expect(await positionsOf(a!.id)).toEqual([0, 1, 2]);
    expect((await prisma.card.findUniqueOrThrow({ where: { id: second.body.id } })).description).toBeNull();
  });

  it('CA-2: título inválido dá 400 com a mensagem do título e nada é criado', async () => {
    const [a] = await lanes();
    for (const body of [{ title: '' }, { title: '   ' }, { title: 'a'.repeat(201) }, { title: 'a\u0000b' }, { title: 7 }, { description: 'x' }, {}]) {
      await request(server()).post(`/api/kanban/lanes/${a!.id}/cards`).send(body).expect(400).expect(TITLE_ERROR);
    }
    await request(server()).post(`/api/kanban/lanes/${a!.id}/cards`).expect(400).expect(TITLE_ERROR);
    expect(await prisma.card.count()).toBe(0);
    await request(server()).post(`/api/kanban/lanes/${a!.id}/cards`).send({ title: 'a'.repeat(200) }).expect(201);
  });

  it('CA-2: descrição inválida dá 400 com a mensagem da descrição e nada é criado', async () => {
    const [a] = await lanes();
    for (const description of ['a'.repeat(50001), 'a\u0000b', 7, null]) {
      await request(server()).post(`/api/kanban/lanes/${a!.id}/cards`).send({ title: 'ok', description }).expect(400).expect(DESCRIPTION_ERROR);
    }
    expect(await prisma.card.count()).toBe(0);
    await request(server()).post(`/api/kanban/lanes/${a!.id}/cards`).send({ title: 'ok', description: 'a'.repeat(50000) }).expect(201);
  });

  it('CA-2: raia inexistente dá 404 e id que não é inteiro positivo dá 400, sem criar', async () => {
    await board();
    for (const id of ['99999', '2147483648']) await request(server()).post(`/api/kanban/lanes/${id}/cards`).send({ title: 'x' }).expect(404);
    for (const id of ['0', 'abc', '1.5', '-1']) await request(server()).post(`/api/kanban/lanes/${id}/cards`).send({ title: 'x' }).expect(400);
    expect(await prisma.card.count()).toBe(0);
  });

  it('CA-3: edita só o que veio, descrição vazia remove, e o GET mostra', async () => {
    const [a] = await lanes();
    const [card] = await fill(a!.id, ['Original']);
    await request(server()).patch(`/api/kanban/cards/${card!.id}`).send({ description: ' notas ' }).expect(200)
      .expect({ id: card!.id, laneId: a!.id, title: 'Original', description: 'notas' });
    await request(server()).patch(`/api/kanban/cards/${card!.id}`).send({ title: '  Novo ' }).expect(200)
      .expect({ id: card!.id, laneId: a!.id, title: 'Novo', description: 'notas' });
    expect((await lanes())[0]!.cards[0]).toMatchObject({ title: 'Novo', description: 'notas' });
    await request(server()).patch(`/api/kanban/cards/${card!.id}`).send({ description: '' }).expect(200)
      .expect({ id: card!.id, laneId: a!.id, title: 'Novo' });
    expect((await lanes())[0]!.cards[0]).not.toHaveProperty('description');
    expect((await prisma.card.findUniqueOrThrow({ where: { id: card!.id } })).description).toBeNull();
  });

  it('CA-3: corpo inválido, vazio ou com chave de movimento dá 400 e nada muda; cartão inexistente dá 404', async () => {
    const [a] = await lanes();
    const [card] = await fill(a!.id, ['Fixo']);
    const before = await board();
    const url = `/api/kanban/cards/${card!.id}`;
    for (const body of [{ title: '' }, { title: '  ' }, { title: 'a'.repeat(201) }, { title: 'a\u0000' }, { title: 3 }]) {
      await request(server()).patch(url).send(body).expect(400).expect(TITLE_ERROR);
    }
    for (const body of [{ description: 'a'.repeat(50001) }, { description: 'x\u0000' }, { description: 9 }]) {
      await request(server()).patch(url).send(body).expect(400).expect(DESCRIPTION_ERROR);
    }
    for (const body of [{}, { laneId: 2 }, { position: 0 }, { title: 'Outro', laneId: 2 }, { title: 'Outro', position: 0 }]) {
      await request(server()).patch(url).send(body).expect(400);
    }
    await request(server()).patch(url).expect(400);
    expect(await board()).toEqual(before);
    for (const id of ['99999', '2147483648']) await request(server()).patch(`/api/kanban/cards/${id}`).send({ title: 'x' }).expect(404);
    for (const id of ['0', 'abc', '-1']) await request(server()).patch(`/api/kanban/cards/${id}`).send({ title: 'x' }).expect(400);
  });

  it('CA-4: exclui com 204, os seguintes sobem sem buraco e a segunda exclusão dá 404', async () => {
    const [a] = await lanes();
    const [c1, c2, c3] = await fill(a!.id, ['c1', 'c2', 'c3']);
    await request(server()).delete(`/api/kanban/cards/${c2!.id}`).expect(204);
    expect(await titlesOf(a!.id)).toEqual(['c1', 'c3']);
    expect(await positionsOf(a!.id)).toEqual([0, 1]);
    await request(server()).delete(`/api/kanban/cards/${c2!.id}`).expect(404);
    await request(server()).delete(`/api/kanban/cards/${c1!.id}`).expect(204);
    expect(await titlesOf(a!.id)).toEqual(['c3']);
    expect(await positionsOf(a!.id)).toEqual([0]);
    await request(server()).delete('/api/kanban/cards/abc').expect(400);
    await request(server()).delete('/api/kanban/cards/2147483648').expect(404);
    expect(await prisma.card.findUnique({ where: { id: c3!.id } })).not.toBeNull();
  });

  it('CA-5: reordena na mesma raia (cima, baixo, mesma, fim) com posições 0 a n-1', async () => {
    const [a] = await lanes();
    const [c1, c2, , c4] = await fill(a!.id, ["c1", "c2", "c3", "c4"]);
    const res = await move(c4!.id, a!.id, 0).expect(200);
    expect(res.body).toEqual({ id: c4!.id, laneId: a!.id, title: 'c4' });
    expect(await titlesOf(a!.id)).toEqual(['c4', 'c1', 'c2', 'c3']);
    expect(await positionsOf(a!.id)).toEqual(dense(4));
    await move(c4!.id, a!.id, 2).expect(200);
    expect(await titlesOf(a!.id)).toEqual(['c1', 'c2', 'c4', 'c3']);
    await move(c2!.id, a!.id, 1).expect(200);
    expect(await titlesOf(a!.id)).toEqual(['c1', 'c2', 'c4', 'c3']);
    await move(c1!.id, a!.id, 3).expect(200);
    expect(await titlesOf(a!.id)).toEqual(['c2', 'c4', 'c3', 'c1']);
    expect(await positionsOf(a!.id)).toEqual(dense(4));
    expect(await prisma.card.count()).toBe(4);
  });

  it('CA-6: move para outra raia no início, no meio e no fim, fechando e abrindo espaço', async () => {
    const [a, b] = await lanes();
    const [a1, a2, a3, a4] = await fill(a!.id, ['a1', 'a2', 'a3', 'a4']);
    await fill(b!.id, ['b1', 'b2']);
    const res = await move(a2!.id, b!.id, 0).expect(200);
    expect(res.body).toEqual({ id: a2!.id, laneId: b!.id, title: 'a2' });
    expect(await titlesOf(a!.id)).toEqual(['a1', 'a3', 'a4']);
    expect(await titlesOf(b!.id)).toEqual(['a2', 'b1', 'b2']);
    await move(a3!.id, b!.id, 2).expect(200);
    expect(await titlesOf(a!.id)).toEqual(['a1', 'a4']);
    expect(await titlesOf(b!.id)).toEqual(['a2', 'b1', 'a3', 'b2']);
    await move(a1!.id, b!.id, 4).expect(200);
    expect(await titlesOf(a!.id)).toEqual(['a4']);
    expect(await titlesOf(b!.id)).toEqual(['a2', 'b1', 'a3', 'b2', 'a1']);
    expect(await positionsOf(a!.id)).toEqual(dense(1));
    expect(await positionsOf(b!.id)).toEqual(dense(5));
    await move(a4!.id, (await lanes())[2]!.id, 0).expect(200);
    expect(await titlesOf(a!.id)).toEqual([]);
    expect(await titlesOf((await lanes())[2]!.id)).toEqual(['a4']);
  });

  it('CA-7: movimento inválido dá 404 ou 400 e nada muda', async () => {
    const [a, b] = await lanes();
    const [a1, a2] = await fill(a!.id, ['a1', 'a2']);
    await fill(b!.id, ['b1']);
    const before = await board();
    const rows = () => prisma.card.findMany({ orderBy: { id: 'asc' } });
    const rowsBefore = await rows();
    await move(a1!.id, 99999, 0).expect(404);
    await move(a1!.id, 2147483648, 0).expect(404);
    await move(99999, b!.id, 0).expect(404);
    await move(2147483648, b!.id, 0).expect(404);
    await move(a1!.id, b!.id, 2).expect(400);
    await move(a1!.id, a!.id, 2).expect(400);
    await move(a1!.id, b!.id, -1).expect(400);
    await move(a1!.id, b!.id, 0.5).expect(400);
    await move(a1!.id, b!.id, '0' as unknown as number).expect(400);
    await request(server()).post(`/api/kanban/cards/${a2!.id}/move`).send({ position: 0 }).expect(400);
    await request(server()).post(`/api/kanban/cards/${a2!.id}/move`).send({ laneId: b!.id }).expect(400);
    await request(server()).post(`/api/kanban/cards/${a2!.id}/move`).expect(400);
    await request(server()).post('/api/kanban/cards/abc/move').send({ laneId: b!.id, position: 0 }).expect(400);
    expect(await board()).toEqual(before);
    expect(await rows()).toEqual(rowsBefore);
  });

  it('CA-8: 30 movimentos ao mesmo tempo entre duas raias não perdem nem duplicam cartões e as posições ficam 0 a n-1', async () => {
    const [a, b] = await lanes();
    const left = await fill(a!.id, Array.from({ length: 8 }, (_, n) => `a${n}`));
    const right = await fill(b!.id, Array.from({ length: 8 }, (_, n) => `b${n}`));
    const all = [...left, ...right];
    const results = await Promise.all(Array.from({ length: 30 }, (_, index) => {
      const card = all[(index * 7) % all.length]!;
      const lane = index % 2 === 0 ? a!.id : b!.id;
      return move(card.id, lane, 0);
    }));
    expect(results.every((res) => res.status === 200)).toBe(true);
    const after = await lanes();
    const seen = [...after[0]!.cards, ...after[1]!.cards].map((card) => card.id).sort((x, y) => x - y);
    expect(seen).toEqual(all.map((card) => card.id).sort((x, y) => x - y));
    expect(await positionsOf(a!.id)).toEqual(dense(after[0]!.cards.length));
    expect(await positionsOf(b!.id)).toEqual(dense(after[1]!.cards.length));
  });

  it('CA-8: dois movimentos em sequência do mesmo cartão terminam na posição do último', async () => {
    const [a, b] = await lanes();
    const [a1] = await fill(a!.id, ['a1', 'a2']);
    await fill(b!.id, ['b1', 'b2']);
    await move(a1!.id, b!.id, 1).expect(200);
    await move(a1!.id, a!.id, 1).expect(200);
    expect(await titlesOf(a!.id)).toEqual(['a2', 'a1']);
    expect(await titlesOf(b!.id)).toEqual(['b1', 'b2']);
    expect(await positionsOf(a!.id)).toEqual([0, 1]);
  });

  it('CA-9: apagar a raia com moveCardsTo leva os cartões criados pela rota ao fim do destino, na mesma ordem, contíguos', async () => {
    const [a, b] = await lanes();
    await fill(a!.id, ['a1', 'a2', 'a3']);
    await fill(b!.id, ['b1', 'b2']);
    await request(server()).delete(`/api/kanban/lanes/${a!.id}`).query({ moveCardsTo: b!.id }).expect(204);
    const after = await lanes();
    expect(after.map((lane) => lane.id)).not.toContain(a!.id);
    expect(after[0]!.cards.map((card) => card.title)).toEqual(['b1', 'b2', 'a1', 'a2', 'a3']);
    expect(await positionsOf(b!.id)).toEqual(dense(5));
  });
});
