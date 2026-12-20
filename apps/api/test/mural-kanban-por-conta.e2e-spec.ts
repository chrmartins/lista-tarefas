import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  NOTE_NOT_FOUND_MESSAGE, PROJECT_NAME_TAKEN_MESSAGE, PROJECT_NOT_FOUND_MESSAGE,
  type KanbanBoard, type KanbanProject, type Note,
} from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { resetContas } from './support/db.js';

const naoEncontrado = (message: string) => ({ statusCode: 404, message, error: 'Not Found' });
const RECADO = naoEncontrado(NOTE_NOT_FOUND_MESSAGE);
const PROJETO = naoEncontrado(PROJECT_NOT_FOUND_MESSAGE);
const RAIA = naoEncontrado('Raia não encontrada');
const CARTAO = naoEncontrado('Cartão não encontrado');

type Metodo = 'get' | 'post' | 'patch' | 'delete';
type Pedido = [Metodo, string, object?];

describe('mural e Kanban por conta (TESTE-20)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let nextIp = 0;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    // CASCADE: leva junto tarefas, recados e projetos (com raias e cartões).
    await resetContas();
  });

  afterEach(async () => {
    await app.close();
  });

  const conta = async (nome: string) => {
    const response = await request(app.getHttpServer()).post('/api/auth/cadastro')
      .set('x-forwarded-for', `192.0.2.${++nextIp}`)
      .send({ nome, email: `${nome.toLowerCase()}@exemplo.com`, senha: 'segredo-123' })
      .expect(201);
    const cookie = [response.headers['set-cookie'] ?? []].flat()[0]!.split(';')[0]!;
    const enviar = (metodo: Metodo, url: string, body?: object) => {
      const pedido = request(app.getHttpServer())[metodo](url).set('Cookie', cookie);
      return body ? pedido.send(body) : pedido;
    };
    return { id: (response.body as { id: number }).id, enviar };
  };
  type Conta = Awaited<ReturnType<typeof conta>>;

  const recado = async (quem: Conta, text: string) =>
    (await quem.enviar('post', '/api/notes', { text, x: 1, y: 1 }).expect(201)).body as Note;
  const recados = async (quem: Conta) => (await quem.enviar('get', '/api/notes').expect(200)).body as Note[];
  const resumo = (notes: Note[]) => notes.map(({ text, position, z }) => ({ text, position, z }));
  const projetos = async (quem: Conta) =>
    (await quem.enviar('get', '/api/kanban/boards').expect(200)).body as KanbanProject[];
  /** Projeto com um cartão na primeira raia. */
  const projeto = async (quem: Conta, name: string) => {
    const { id } = (await quem.enviar('post', '/api/kanban/boards', { name }).expect(201)).body as KanbanProject;
    const { lanes } = (await quem.enviar('get', `/api/kanban/boards/${id}`).expect(200)).body as KanbanBoard;
    const card = (await quem.enviar('post', `/api/kanban/lanes/${lanes[0]!.id}/cards`, { title: `Cartão de ${name}` }).expect(201)).body as { id: number };
    return { id, raias: lanes.map((lane) => lane.id), cartao: card.id };
  };
  /** Tudo o que há no banco, para conferir que um pedido recusado não mudou nada em conta nenhuma. */
  const banco = async () => ({
    notes: await prisma.note.findMany({ orderBy: { id: 'asc' } }),
    boards: await prisma.board.findMany({ orderBy: { id: 'asc' } }),
    lanes: await prisma.lane.findMany({ orderBy: { id: 'asc' } }),
    cards: await prisma.card.findMany({ orderBy: { id: 'asc' } }),
  });
  const recusa = async (quem: Conta, pedidos: Pedido[], esperado: object) => {
    const antes = await banco();
    for (const [metodo, url, body] of pedidos) {
      const response = await quem.enviar(metodo, url, body);
      expect({ pedido: `${metodo} ${url}`, status: response.status, body: response.body as unknown })
        .toEqual({ pedido: `${metodo} ${url}`, status: 404, body: esperado });
    }
    expect(await banco()).toEqual(antes);
  };

  it('CA-1: cada conta lista, cria e reordena só os próprios recados, com posição e camada só dela', async () => {
    const ana = await conta('Ana');
    const bia = await conta('Bia');
    for (const text of ['a1', 'a2', 'a3']) await recado(ana, text);
    const b1 = await recado(bia, 'b1');
    const b2 = await recado(bia, 'b2');
    expect([b1.position, b1.z, b2.position, b2.z]).toEqual([0, 1, 1, 2]);

    const movidos = (await bia.enviar('post', `/api/notes/${b2.id}/move`, { position: 0 }).expect(200)).body as Note[];
    expect(resumo(movidos)).toEqual([{ text: 'b2', position: 0, z: 2 }, { text: 'b1', position: 1, z: 1 }]);
    // Trazer para a frente passa só o topo dela (2), não o da outra conta (3).
    const frente = (await bia.enviar('patch', `/api/notes/${b1.id}`, { front: true }).expect(200)).body as Note;
    expect(frente.z).toBe(3);
    // A posição fora do intervalo vale a contagem dela (2), não a de todos (5).
    await bia.enviar('post', `/api/notes/${b1.id}/move`, { position: 2 }).expect(400);
    await bia.enviar('post', '/api/notes', { text: 'longe', x: 1, y: 1, position: 3 }).expect(400);

    expect(resumo(await recados(ana))).toEqual([
      { text: 'a1', position: 0, z: 1 }, { text: 'a2', position: 1, z: 2 }, { text: 'a3', position: 2, z: 3 },
    ]);
    expect(resumo(await recados(bia))).toEqual([{ text: 'b2', position: 0, z: 2 }, { text: 'b1', position: 1, z: 3 }]);
  });

  it('CA-2: recado de outra conta, ativo ou excluído, dá 404 em editar, mover, excluir e restaurar', async () => {
    const ana = await conta('Ana');
    const bia = await conta('Bia');
    const ativo = await recado(bia, 'ativo');
    const excluido = await recado(bia, 'excluído');
    const vencido = await recado(bia, 'vencido');
    await bia.enviar('delete', `/api/notes/${excluido.id}`).expect(204);
    await bia.enviar('delete', `/api/notes/${vencido.id}`).expect(204);
    // Fora da janela de restaurar: o alheio dá 404, não 410.
    await prisma.note.update({ where: { id: vencido.id }, data: { deletedAt: new Date(Date.now() - 120_000) } });
    const pedidos = (id: number): Pedido[] => [
      ['patch', `/api/notes/${id}`, { text: 'invadido' }],
      ['patch', `/api/notes/${id}`, { front: true }],
      ['post', `/api/notes/${id}/move`, { position: 0 }],
      ['delete', `/api/notes/${id}`],
      ['post', `/api/notes/${id}/restore`],
    ];
    // O vencido primeiro: a purga oportunista de qualquer escrita o apagaria.
    const response = await ana.enviar('post', `/api/notes/${vencido.id}/restore`);
    expect([response.status, response.body]).toEqual([404, RECADO]);
    await recusa(ana, [...pedidos(ativo.id), ...pedidos(excluido.id)], RECADO);
  });

  it('CA-3: o nome do projeto é único por conta, ao criar e ao renomear, e a lista é só a própria', async () => {
    const ana = await conta('Ana');
    const bia = await conta('Bia');
    await projeto(ana, 'Casa');
    expect(await projetos(bia)).toEqual([]);

    const dela = (await bia.enviar('post', '/api/kanban/boards', { name: 'Casa' }).expect(201)).body as KanbanProject;
    expect((await bia.enviar('post', '/api/kanban/boards', { name: 'casa' }).expect(409)).body)
      .toMatchObject({ message: PROJECT_NAME_TAKEN_MESSAGE });
    const outro = (await bia.enviar('post', '/api/kanban/boards', { name: 'Obra' }).expect(201)).body as KanbanProject;
    expect((await bia.enviar('patch', `/api/kanban/boards/${outro.id}`, { name: 'CASA' }).expect(409)).body)
      .toMatchObject({ message: PROJECT_NAME_TAKEN_MESSAGE });
    // Um nome que só a outra conta usa está livre ao renomear.
    await ana.enviar('post', '/api/kanban/boards', { name: 'Viagem' }).expect(201);
    await bia.enviar('patch', `/api/kanban/boards/${outro.id}`, { name: 'Viagem' }).expect(200);

    expect((await projetos(bia)).map(({ id, name }) => ({ id, name })))
      .toEqual([{ id: dela.id, name: 'Casa' }, { id: outro.id, name: 'Viagem' }]);
    expect((await projetos(ana)).map((p) => p.name)).toEqual(['Casa', 'Viagem']);
  });

  it('CA-4: projeto de outra conta dá 404 em abrir, renomear, excluir e criar raia', async () => {
    const ana = await conta('Ana');
    const bia = await conta('Bia');
    await projeto(ana, 'Casa');
    const dela = await projeto(bia, 'Obra');
    await recusa(ana, [
      ['get', `/api/kanban/boards/${dela.id}`],
      ['patch', `/api/kanban/boards/${dela.id}`, { name: 'Invadido' }],
      // Nem o nome repetido de Ana vira 409: o projeto nem existe para ela.
      ['patch', `/api/kanban/boards/${dela.id}`, { name: 'Casa' }],
      ['delete', `/api/kanban/boards/${dela.id}`],
      ['post', `/api/kanban/boards/${dela.id}/lanes`, { name: 'Raia' }],
    ], PROJETO);
  });

  it('CA-5: raia e cartão de outra conta dão 404 em toda operação', async () => {
    const ana = await conta('Ana');
    const bia = await conta('Bia');
    const minha = await projeto(ana, 'Casa');
    const dela = await projeto(bia, 'Obra');
    const [cheia, vazia] = dela.raias;
    await recusa(ana, [
      ['patch', `/api/kanban/lanes/${cheia}`, { name: 'Invadida' }],
      ['post', `/api/kanban/lanes/${cheia}/move`, { position: 1 }],
      // Nem a posição fora do intervalo revela que a raia existe.
      ['post', `/api/kanban/lanes/${cheia}/move`, { position: 9 }],
      ['delete', `/api/kanban/lanes/${vazia}`],
      ['delete', `/api/kanban/lanes/${cheia}?moveCardsTo=${vazia}`],
      ['delete', `/api/kanban/lanes/${vazia}?moveCardsTo=${minha.raias[0]}`],
      ['post', `/api/kanban/lanes/${cheia}/cards`, { title: 'Invasor' }],
    ], RAIA);
    await recusa(ana, [
      ['patch', `/api/kanban/cards/${dela.cartao}`, { title: 'Invadido' }],
      ['post', `/api/kanban/cards/${dela.cartao}/move`, { laneId: minha.raias[0], position: 0 }],
      ['post', `/api/kanban/cards/${dela.cartao}/move`, { laneId: vazia, position: 0 }],
      ['delete', `/api/kanban/cards/${dela.cartao}`],
    ], CARTAO);
  });

  it('CA-6: id de raia de outra conta no corpo ou na consulta dá 404 e nada muda nas duas contas', async () => {
    const ana = await conta('Ana');
    const bia = await conta('Bia');
    const minha = await projeto(ana, 'Casa');
    const dela = await projeto(bia, 'Obra');
    await recusa(ana, [
      ['post', `/api/kanban/cards/${minha.cartao}/move`, { laneId: dela.raias[0], position: 0 }],
      ['delete', `/api/kanban/lanes/${minha.raias[0]}?moveCardsTo=${dela.raias[0]}`],
      ['delete', `/api/kanban/lanes/${minha.raias[1]}?moveCardsTo=${dela.raias[0]}`],
    ], RAIA);
  });

  it('CA-7: a primeira conta herda recados e projetos sem dono, sem mudar o resto; a seguinte não recebe nada', async () => {
    const note = { x: 1, y: 1, width: 14, height: 14, z: 1 };
    await prisma.note.createMany({
      data: [
        { ...note, text: 'antigo', position: 0 },
        { ...note, text: 'antigo excluído', position: 1, deletedAt: new Date() },
      ],
    });
    await prisma.board.create({
      data: { name: 'Meu quadro', lanes: { create: [{ name: 'A fazer', position: 0, cards: { create: [{ title: 'antigo', position: 0 }] } }] } },
    });
    await prisma.todo.create({ data: { title: 'antiga', plannedDate: new Date('2026-03-10') } });
    const antes = await banco();

    const ana = await conta('Ana');
    const bia = await conta('Bia');

    const depois = await banco();
    expect(depois.notes).toEqual(antes.notes.map((row) => ({ ...row, userId: ana.id })));
    expect(depois.boards).toEqual(antes.boards.map((row) => ({ ...row, userId: ana.id })));
    expect([depois.lanes, depois.cards]).toEqual([antes.lanes, antes.cards]);
    expect((await prisma.todo.findMany()).map((todo) => todo.userId)).toEqual([ana.id]);
    expect((await recados(ana)).map((n) => n.text)).toEqual(['antigo']);
    const [meu] = await projetos(ana);
    expect(meu).toMatchObject({ name: 'Meu quadro', laneCount: 1, cardCount: 1 });
    expect([await recados(bia), await projetos(bia)]).toEqual([[], []]);
  });
});
