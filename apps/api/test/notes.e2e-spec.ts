import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Note } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { iniciarComSessao } from './support/auth.js';
import { resetNotes } from './support/db.js';

const bad = (message: string) => ({ statusCode: 400, message, error: 'Bad Request' });
const TEXT_ERROR = bad('text é obrigatório e deve ter até 280 caracteres');
const UPDATE_ERROR = bad('informe text, color, x, y, width, height e/ou front: true; camada e ordem são do servidor');
const POSITION_ERROR = bad('position deve ser um inteiro dentro das posições do mural');
const ID_ERROR = bad('id deve ser um inteiro positivo');
const NOT_FOUND = { statusCode: 404, message: 'Recado não encontrado', error: 'Not Found' };
const NOTE_KEYS = ['color', 'createdAt', 'height', 'id', 'position', 'text', 'updatedAt', 'width', 'x', 'y', 'z'];

describe('/api/notes', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeEach(async () => {
    await resetNotes();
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
  const list = async () => (await request(server()).get('/api/notes').expect(200)).body as Note[];
  const add = async (body: Record<string, unknown> = {}) =>
    (await request(server()).post('/api/notes').send({ text: 'Recado', x: 1, y: 2, ...body }).expect(201)).body as Note;
  const patch = (id: number | string, body: unknown) => request(server()).patch(`/api/notes/${id}`).send(body as object);
  const move = (id: number | string, body: unknown) => request(server()).post(`/api/notes/${id}/move`).send(body as object);
  /** Tudo o que está gravado, na ordem do id. */
  const rows = () => prisma.note.findMany({ orderBy: { id: 'asc' } });
  const positions = async () => (await rows()).filter((row) => row.deletedAt === null).map((row) => [row.id, row.position]);

  it('CA-1: lista só os ativos, por position e depois id, com todos os campos; sem recados, []', async () => {
    expect(await list()).toEqual([]);
    const a = await add({ text: 'A' });
    const b = await add({ text: 'B' });
    const c = await add({ text: 'C' });
    const d = await add({ text: 'D' });
    await prisma.note.update({ where: { id: a.id }, data: { position: 1 } });
    await prisma.note.update({ where: { id: b.id }, data: { position: 0 } });
    await prisma.note.update({ where: { id: c.id }, data: { position: 1 } });
    await prisma.note.update({ where: { id: d.id }, data: { position: 0, deletedAt: new Date() } });
    const notes = await list();
    expect(notes.map((note) => note.text)).toEqual(['B', 'A', 'C']);
    for (const note of notes) expect(Object.keys(note).sort()).toEqual(NOTE_KEYS);
    expect(notes[1]).toEqual({ ...a, position: 1, updatedAt: expect.any(String) });
    expect(new Date(notes[1]!.createdAt).toISOString()).toBe(notes[1]!.createdAt);
  });

  it('CA-2: cria com texto aparado, padrões, z acima de todos e position no fim; position 0 empurra os outros', async () => {
    const first = await request(server()).post('/api/notes').send({ text: '  Comprar pão  ', x: 3.5, y: 40 }).expect(201);
    expect(first.body).toEqual({
      id: expect.any(Number), text: 'Comprar pão', color: 'amarelo', x: 3.5, y: 40, width: 14, height: 14,
      z: expect.any(Number), position: 0, createdAt: expect.any(String), updatedAt: expect.any(String),
    });
    const second = await add({ text: 'Ligar', color: 'rosa', width: 20, height: 18 });
    expect(second).toMatchObject({ text: 'Ligar', color: 'rosa', x: 1, y: 2, width: 20, height: 18, position: 1 });
    expect(second.z).toBeGreaterThan(first.body.z);
    const third = await add({ text: 'Primeiro', position: 0 });
    expect(third.position).toBe(0);
    expect(third.z).toBeGreaterThan(second.z);
    expect(await positions()).toEqual([[first.body.id, 1], [second.id, 2], [third.id, 0]]);
    expect((await list()).map((note) => note.text)).toEqual(['Primeiro', 'Comprar pão', 'Ligar']);
    await request(server()).post('/api/notes').send({ text: 'Longe', x: 0, y: 0, position: 4 }).expect(400).expect(POSITION_ERROR);
  });

  it('CA-3: texto vazio ou só com espaços cria e atualiza gravando vazio', async () => {
    for (const text of ['', '   ']) {
      const created = (await request(server()).post('/api/notes').send({ text, x: 0, y: 0 }).expect(201)).body as Note;
      expect(created.text, JSON.stringify(text)).toBe('');
      const note = await add({ text: 'Antes' });
      const updated = (await patch(note.id, { text }).expect(200)).body as Note;
      expect(updated.text, JSON.stringify(text)).toBe('');
    }
    expect((await rows()).map((row) => row.text)).toEqual(['', '', '', '']);
  });

  it('CA-3: texto com 281, com NUL ou que não é texto dá 400 no criar e no atualizar, sem mudar o banco', async () => {
    const note = await add();
    const before = await rows();
    for (const text of ['a'.repeat(281), 'a\u0000b', 5, null, ['a']]) {
      await request(server()).post('/api/notes').send({ text, x: 0, y: 0 }).expect(400).expect(TEXT_ERROR);
      await patch(note.id, { text }).expect(400).expect(TEXT_ERROR);
    }
    await request(server()).post('/api/notes').send({ x: 0, y: 0 }).expect(400).expect(TEXT_ERROR);
    expect(await rows()).toEqual(before);
  });

  it('CA-4: cor, largura, altura, x e y fora do limite, como texto ou null dão 400 com a mensagem do campo, sem mudar o banco', async () => {
    const note = await add();
    const before = await rows();
    const cases: [string, unknown[], string][] = [
      ['color', ['azul', 'Amarelo', 3, null], 'color deve ser amarelo, rosa, menta, ceu ou pessego'],
      ['width', [9.99, 28.01, '14', null], 'width deve ser um número de 10 a 28'],
      ['height', [7.99, 24.01, '14', null], 'height deve ser um número de 8 a 24'],
      ['x', [-0.01, 100.01, '1', null], 'x deve ser um número de 0 a 100'],
      ['y', [-0.01, 1000.01, '1', null], 'y deve ser um número de 0 a 1000'],
    ];
    for (const [field, values, message] of cases) {
      for (const value of values) {
        await request(server()).post('/api/notes').send({ text: 'x', x: 0, y: 0, [field]: value }).expect(400).expect(bad(message));
        await patch(note.id, { [field]: value }).expect(400).expect(bad(message));
      }
    }
    expect(await rows()).toEqual(before);
  });

  it('CA-5: PATCH grava só o que veio; geometria e front sobem o z, texto e cor não; corpo vazio ou chave do servidor dá 400', async () => {
    let a = await add({ text: 'A', color: 'menta' });
    const b = await add({ text: 'B' });
    const changed = (await patch(a.id, { text: ' Novo ' }).expect(200)).body as Note;
    expect(changed).toEqual({ ...a, text: 'Novo', updatedAt: expect.any(String) });
    a = (await patch(a.id, { color: 'ceu' }).expect(200)).body as Note;
    expect(a).toMatchObject({ text: 'Novo', color: 'ceu', z: changed.z });
    expect(a.z).toBeLessThan(b.z);

    let top = b;
    let target = a;
    for (const [field, value] of [['x', 7.25], ['y', 30], ['width', 22], ['height', 9]] as const) {
      const updated = (await patch(target.id, { [field]: value }).expect(200)).body as Note;
      expect(updated, field).toEqual({ ...target, [field]: value, z: expect.any(Number), updatedAt: expect.any(String) });
      expect(updated.z, field).toBeGreaterThan(top.z);
      [top, target] = [updated, top];
    }
    const front = (await patch(target.id, { front: true }).expect(200)).body as Note;
    expect(front).toEqual({ ...target, z: expect.any(Number), updatedAt: expect.any(String) });
    expect(front.z).toBeGreaterThan(top.z);

    const before = await rows();
    for (const body of [{}, { z: 99 }, { position: 0 }, { id: 5 }, { outra: 1 }, { text: 'x', z: 1 }, { front: false }]) {
      await patch(front.id, body).expect(400).expect(UPDATE_ERROR);
    }
    expect(await rows()).toEqual(before);
  });

  it('CA-6: move para o início, o meio e o fim, devolve a lista e grava 0, 1, 2; posição inválida dá 400', async () => {
    const a = await add({ text: 'A' });
    const b = await add({ text: 'B' });
    const c = await add({ text: 'C' });
    const toStart = (await move(c.id, { position: 0 }).expect(200)).body as Note[];
    expect(toStart.map((note) => note.text)).toEqual(['C', 'A', 'B']);
    expect(toStart.map((note) => note.position)).toEqual([0, 1, 2]);
    expect(await positions()).toEqual([[a.id, 1], [b.id, 2], [c.id, 0]]);
    expect(((await move(c.id, { position: 1 }).expect(200)).body as Note[]).map((note) => note.text)).toEqual(['A', 'C', 'B']);
    expect(((await move(a.id, { position: 2 }).expect(200)).body as Note[]).map((note) => note.text)).toEqual(['C', 'B', 'A']);
    expect(await positions()).toEqual([[a.id, 2], [b.id, 1], [c.id, 0]]);

    const before = await rows();
    for (const body of [{ position: -1 }, { position: 1.5 }, { position: 3 }, { position: '1' }, { position: null }, {}]) {
      await move(a.id, body).expect(400).expect(POSITION_ERROR);
    }
    expect(await rows()).toEqual(before);
  });

  it('CA-7: exclui e restaura com os mesmos campos; 404 ao excluir de novo, 409 ao restaurar ativo, 410 depois de 60 s; vencido sai na escrita seguinte', async () => {
    const a = await add({ text: 'A', color: 'pessego', x: 12.5, y: 80, width: 11, height: 9 });
    const b = await add({ text: 'B' });
    await request(server()).delete(`/api/notes/${a.id}`).expect(204);
    expect((await list()).map((note) => note.id)).toEqual([b.id]);
    await request(server()).delete(`/api/notes/${a.id}`).expect(404).expect(NOT_FOUND);
    const restored = (await request(server()).post(`/api/notes/${a.id}/restore`).expect(200)).body as Note;
    expect(restored).toEqual({ ...a, updatedAt: expect.any(String) });
    expect(await list()).toEqual([{ ...a, updatedAt: expect.any(String) }, b]);
    await request(server()).post(`/api/notes/${b.id}/restore`).expect(409)
      .expect({ statusCode: 409, message: 'O recado não está excluído.', error: 'Conflict' });

    await request(server()).delete(`/api/notes/${b.id}`).expect(204);
    await prisma.note.update({ where: { id: b.id }, data: { deletedAt: new Date(Date.now() - 61_000) } });
    await request(server()).post(`/api/notes/${b.id}/restore`).expect(410)
      .expect({ statusCode: 410, message: 'O prazo para desfazer a exclusão acabou.', error: 'Gone' });

    const c = await add({ text: 'C' });
    await prisma.note.update({ where: { id: c.id }, data: { deletedAt: new Date(Date.now() - 61_000) } });
    const recent = await add({ text: 'D' });
    await request(server()).delete(`/api/notes/${recent.id}`).expect(204);
    await patch(a.id, { text: 'escrita seguinte' }).expect(200);
    expect(await prisma.note.findUnique({ where: { id: c.id } })).toBeNull();
    expect(await prisma.note.findUnique({ where: { id: recent.id } })).not.toBeNull();
  });

  it('CA-8: id que não é inteiro positivo dá 400 e id inexistente dá 404 em PATCH, DELETE, move e restore', async () => {
    const note = await add();
    const routes = [
      (id: string) => patch(id, { text: 'x' }),
      (id: string) => request(server()).delete(`/api/notes/${id}`),
      (id: string) => move(id, { position: 0 }),
      (id: string) => request(server()).post(`/api/notes/${id}/restore`),
    ];
    for (const [index, route] of routes.entries()) {
      for (const id of ['abc', '0', '-1', '1.5']) await route(id).expect(400).expect(ID_ERROR);
      for (const id of [String(note.id + 1000), '2147483648', '99999999999999999999']) {
        const res = await route(id);
        expect(res.status, `rota ${index} id ${id}`).toBe(404);
        expect(res.body).toEqual(NOT_FOUND);
      }
    }
    expect((await list()).map((item) => item.id)).toEqual([note.id]);
  });

  it('CA-10: cinco criações e cinco front: true em paralelo não repetem z nem position', async () => {
    const created = await Promise.all(Array.from({ length: 5 }, (_, index) =>
      request(server()).post('/api/notes').send({ text: `R${index}`, x: index, y: index }).expect(201)));
    const ids = created.map((res) => (res.body as Note).id);
    const zsAfterCreate = (await rows()).map((row) => row.z);
    expect(new Set(zsAfterCreate).size).toBe(5);
    expect((await rows()).map((row) => row.position).sort((left, right) => left - right)).toEqual([0, 1, 2, 3, 4]);
    await Promise.all(ids.map((id) => patch(id, { front: true }).expect(200)));
    const after = await rows();
    expect(new Set(after.map((row) => row.z)).size).toBe(5);
    expect(after.map((row) => row.position).sort((left, right) => left - right)).toEqual([0, 1, 2, 3, 4]);
  });
});
