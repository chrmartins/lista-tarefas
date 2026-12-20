import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { KanbanBoard } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { iniciarComSessao } from './support/auth.js';
import { resetKanban } from './support/db.js';

const NAME_ERROR = { statusCode: 400, message: 'name é obrigatório e deve ter de 1 a 50 caracteres', error: 'Bad Request' };

describe('/api/kanban (quadro e raias)', () => {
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
  const names = async () => (await board()).lanes.map((lane) => lane.name);
  const ids = async () => (await board()).lanes.map((lane) => lane.id);
  const createLane = async (name: string) => (await request(server()).post(`/api/kanban/boards/${boardId}/lanes`).send({ name }).expect(201)).body as { id: number; name: string };
  /** Posições gravadas no banco, na ordem das raias. */
  const positions = async () => (await prisma.lane.findMany({ orderBy: { position: 'asc' }, select: { position: true } })).map((lane) => lane.position);
  const denseFrom = (count: number) => Array.from({ length: count }, (_, index) => index);
  const addCards = async (laneId: number, titles: string[]) => {
    for (const [position, title] of titles.entries()) await prisma.card.create({ data: { laneId, title, position } });
  };

  it('CA-1: cria o quadro com A fazer, Fazendo e Feito, sem cartões, e o mantém nas chamadas seguintes', async () => {
    const first = await board();
    expect(first.lanes.map((lane) => lane.name)).toEqual(['A fazer', 'Fazendo', 'Feito']);
    expect(first.lanes.every((lane) => lane.cards.length === 0)).toBe(true);
    expect(await board()).toEqual(first);
    expect(await prisma.board.count()).toBe(1);
  });

  it('CA-1: duas chamadas simultâneas resultam num único quadro', async () => {
    const [a, b, c] = await Promise.all([board(), board(), board()]);
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    expect(a.lanes.map((lane) => lane.name)).toEqual(['A fazer', 'Fazendo', 'Feito']);
    expect(await prisma.board.count()).toBe(1);
    expect(await prisma.lane.count()).toBe(3);
  });

  it('CA-2: cria a raia no fim com o nome aparado, 201 e id', async () => {
    await board();
    const response = await request(server()).post(`/api/kanban/boards/${boardId}/lanes`).send({ name: '  Revisão  ' }).expect(201);
    expect(response.body).toEqual({ id: expect.any(Number), name: 'Revisão' });
    const lanes = (await board()).lanes;
    expect(lanes.at(-1)).toMatchObject({ id: response.body.id, name: 'Revisão', cards: [] });
    expect(lanes).toHaveLength(4);
    expect(await positions()).toEqual([0, 1, 2, 3]);
  });

  it('CA-3: recusa nome vazio, só espaços, com 51 caracteres, não texto, com NUL ou sem corpo, e não cria nada', async () => {
    await board();
    for (const body of [{ name: '' }, { name: '   ' }, { name: 'a'.repeat(51) }, { name: 7 }, { name: 'a\u0000b' }, {}]) {
      await request(server()).post(`/api/kanban/boards/${boardId}/lanes`).send(body).expect(400).expect(NAME_ERROR);
    }
    await request(server()).post(`/api/kanban/boards/${boardId}/lanes`).expect(400).expect(NAME_ERROR);
    expect(await names()).toEqual(['A fazer', 'Fazendo', 'Feito']);
    await request(server()).post(`/api/kanban/boards/${boardId}/lanes`).send({ name: 'a'.repeat(50) }).expect(201);
  });

  it('CA-4: com 10 raias, a 11ª dá 409 e o quadro continua com 10', async () => {
    await board();
    for (let n = 4; n <= 10; n += 1) await createLane(`Raia ${n}`);
    await request(server()).post(`/api/kanban/boards/${boardId}/lanes`).send({ name: 'Demais' })
      .expect(409).expect({ statusCode: 409, message: 'o quadro aceita no máximo 10 raias', error: 'Conflict' });
    expect((await board()).lanes).toHaveLength(10);
    expect(await prisma.lane.count()).toBe(10);
  });

  it('CA-5: renomeia com o nome aparado e recusa nome inválido sem mudar', async () => {
    const [first] = (await board()).lanes;
    const response = await request(server()).patch(`/api/kanban/lanes/${first!.id}`).send({ name: '  Backlog ' }).expect(200);
    expect(response.body).toEqual({ id: first!.id, name: 'Backlog' });
    expect(await names()).toEqual(['Backlog', 'Fazendo', 'Feito']);
    for (const body of [{ name: '' }, { name: '  ' }, { name: 'a'.repeat(51) }, { name: 1 }, { name: 'x\u0000' }, {}]) {
      await request(server()).patch(`/api/kanban/lanes/${first!.id}`).send(body).expect(400).expect(NAME_ERROR);
    }
    expect(await names()).toEqual(['Backlog', 'Fazendo', 'Feito']);
  });

  it('CA-6: id inexistente ou acima do máximo dá 404 e nada muda; id que não é inteiro positivo dá 400', async () => {
    await board();
    const before = await board();
    for (const id of ['99999', '2147483648', '99999999999999999999']) {
      await request(server()).patch(`/api/kanban/lanes/${id}`).send({ name: 'x' }).expect(404);
      await request(server()).post(`/api/kanban/lanes/${id}/move`).send({ position: 0 }).expect(404);
      await request(server()).delete(`/api/kanban/lanes/${id}`).expect(404);
    }
    for (const id of ['0', 'abc', '1.5', '-1']) {
      await request(server()).patch(`/api/kanban/lanes/${id}`).send({ name: 'x' }).expect(400);
      await request(server()).post(`/api/kanban/lanes/${id}/move`).send({ position: 0 }).expect(400);
      await request(server()).delete(`/api/kanban/lanes/${id}`).expect(400);
    }
    expect(await board()).toEqual(before);
  });

  it('CA-7: move para a esquerda, para a direita, para a mesma posição e para o fim, com posições 0 a n-1', async () => {
    await board();
    await createLane('D');
    const [a, b, c, d] = await ids() as [number, number, number, number];
    const move = (id: number, position: number) => request(server()).post(`/api/kanban/lanes/${id}/move`).send({ position });
    const order = async () => (await ids());

    await move(d, 0).expect(200);
    expect(await order()).toEqual([d, a, b, c]);
    expect(await positions()).toEqual([0, 1, 2, 3]);
    await move(d, 2).expect(200);
    expect(await order()).toEqual([a, b, d, c]);
    await move(b, 1).expect(200);
    expect(await order()).toEqual([a, b, d, c]);
    const response = await move(a, 3).expect(200);
    expect(await order()).toEqual([b, d, c, a]);
    expect((response.body as KanbanBoard).lanes.map((lane) => lane.id)).toEqual([b, d, c, a]);
    expect(await positions()).toEqual([0, 1, 2, 3]);
  });

  it('CA-7: posição fora de 0 a n-1 ou não inteira dá 400 e nada muda', async () => {
    const before = await board();
    const [a] = before.lanes;
    for (const position of [-1, 3, 99, 1.5, '1', null]) {
      await request(server()).post(`/api/kanban/lanes/${a!.id}/move`).send({ position }).expect(400);
    }
    await request(server()).post(`/api/kanban/lanes/${a!.id}/move`).send({}).expect(400);
    await request(server()).post(`/api/kanban/lanes/${a!.id}/move`).expect(400);
    expect(await board()).toEqual(before);
    expect(await positions()).toEqual([0, 1, 2]);
  });

  it('CA-8: vários movimentos ao mesmo tempo deixam posições 0 a n-1 sem repetição e nenhuma raia some', async () => {
    await board();
    for (let n = 4; n <= 8; n += 1) await createLane(`Raia ${n}`);
    const before = await ids();
    await Promise.all(Array.from({ length: 20 }, (_, index) => request(server())
      .post(`/api/kanban/lanes/${before[index % before.length]}/move`).send({ position: (index * 3) % before.length }).expect(200)));
    expect(await positions()).toEqual(denseFrom(8));
    expect((await ids()).sort((x, y) => x - y)).toEqual([...before].sort((x, y) => x - y));
  });

  it('CA-8: dois movimentos em sequência terminam na ordem do último', async () => {
    await board();
    const [a, b, c] = await ids() as [number, number, number];
    await request(server()).post(`/api/kanban/lanes/${a}/move`).send({ position: 2 }).expect(200);
    await request(server()).post(`/api/kanban/lanes/${c}/move`).send({ position: 0 }).expect(200);
    expect(await ids()).toEqual([c, b, a]);
    expect(await positions()).toEqual([0, 1, 2]);
  });

  it('CA-9: apaga a raia sem cartões com 204 e as outras mantêm a ordem, sem buracos', async () => {
    await board();
    const [a, b, c] = await ids() as [number, number, number];
    await request(server()).delete(`/api/kanban/lanes/${b}`).expect(204);
    expect(await ids()).toEqual([a, c]);
    expect(await positions()).toEqual([0, 1]);
  });

  it('CA-10: raia com cartões sem moveCardsTo dá 409 com a contagem e nada é apagado', async () => {
    const [a, b] = (await board()).lanes;
    await addCards(a!.id, ['um', 'dois']);
    await request(server()).delete(`/api/kanban/lanes/${a!.id}`)
      .expect(409).expect({ statusCode: 409, message: 'a raia tem 2 cartões: escolha outra raia para movê-los', error: 'Conflict' });
    await addCards(b!.id, ['solo']);
    await request(server()).delete(`/api/kanban/lanes/${b!.id}`).expect(409)
      .expect((res) => expect(res.body.message).toBe('a raia tem 1 cartão: escolha outra raia para movê-los'));
    expect(await names()).toEqual(['A fazer', 'Fazendo', 'Feito']);
    expect(await prisma.card.count()).toBe(3);
  });

  it('CA-10: com moveCardsTo, os cartões vão para o fim da outra raia na mesma ordem e a raia é apagada', async () => {
    const [a, b, c] = (await board()).lanes;
    await addCards(a!.id, ['a1', 'a2']);
    await addCards(b!.id, ['b1']);
    await request(server()).delete(`/api/kanban/lanes/${a!.id}`).query({ moveCardsTo: b!.id }).expect(204);
    const after = await board();
    expect(after.lanes.map((lane) => lane.id)).toEqual([b!.id, c!.id]);
    expect(after.lanes[0]!.cards.map((card) => card.title)).toEqual(['b1', 'a1', 'a2']);
    expect(await positions()).toEqual([0, 1]);
    expect((await prisma.card.findMany({ orderBy: { position: 'asc' } })).map((card) => card.position)).toEqual([0, 1, 2]);
  });

  it('CA-10: moveCardsTo inexistente dá 404 e igual à própria raia dá 400, sem mudar nada', async () => {
    const [a] = (await board()).lanes;
    await addCards(a!.id, ['a1']);
    const before = await board();
    await request(server()).delete(`/api/kanban/lanes/${a!.id}`).query({ moveCardsTo: 99999 }).expect(404);
    await request(server()).delete(`/api/kanban/lanes/${a!.id}`).query({ moveCardsTo: a!.id }).expect(400);
    await request(server()).delete(`/api/kanban/lanes/${a!.id}`).query({ moveCardsTo: 'abc' }).expect(400);
    expect(await board()).toEqual(before);
  });

  it('CA-11: a única raia do quadro não pode ser apagada, com ou sem cartões', async () => {
    const [a, b, c] = await ids() as [number, number, number];
    await request(server()).delete(`/api/kanban/lanes/${b}`).expect(204);
    await request(server()).delete(`/api/kanban/lanes/${c}`).expect(204);
    const message = { statusCode: 409, message: 'o quadro precisa ter ao menos uma raia', error: 'Conflict' };
    await request(server()).delete(`/api/kanban/lanes/${a}`).expect(409).expect(message);
    await addCards(a, ['x']);
    await request(server()).delete(`/api/kanban/lanes/${a}`).expect(409).expect(message);
    await request(server()).delete(`/api/kanban/lanes/${a}`).query({ moveCardsTo: 99999 }).expect(404);
    expect(await ids()).toEqual([a]);
    expect(await prisma.card.count()).toBe(1);
  });
});
