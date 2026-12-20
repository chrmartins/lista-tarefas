import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Todo } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { iniciarComSessao } from './support/auth.js';
import { resetTodos } from './support/db.js';

async function startApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await iniciarComSessao(app);
  return app;
}

describe('persistência no banco (TESTE-8)', () => {
  let app: INestApplication | undefined;

  beforeEach(async () => {
    await resetTodos();
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  it('CA-6: a tarefa sobrevive a uma nova instância do app e a próxima recebe o id seguinte', async () => {
    const first = await startApp();
    const created = (await request(first.getHttpServer()).post('/api/todos')
      .send({ title: 'Persistida', plannedDate: '2026-03-04', priority: 'alta', description: 'com descrição' })
      .expect(201)).body as Todo;
    await first.close();

    app = await startApp();
    const server = app.getHttpServer();
    await request(server).get('/api/todos').expect(200).expect([created]);
    expect(created).toMatchObject({ id: 1, description: 'com descrição', priority: 'alta' });
    const next = (await request(server).post('/api/todos')
      .send({ title: 'Seguinte', plannedDate: '2026-03-04' }).expect(201)).body as Todo;
    expect(next.id).toBe(2);
  });

  describe('CA-9: datas sem deslocamento de fuso', () => {
    const originalTz = process.env.TZ;
    afterEach(() => {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    });

    it.each(['America/Los_Angeles', 'Pacific/Kiritimati'])(
      'CA-9: com o processo em %s, plannedDate volta igual, o filtro é inclusivo e createdAt é ISO UTC',
      async (tz) => {
        process.env.TZ = tz;
        app = await startApp();
        const server = app.getHttpServer();
        const dates = ['2024-02-29', '2026-01-01', '2026-12-31'];
        const created: Todo[] = [];
        for (const plannedDate of dates) {
          created.push((await request(server).post('/api/todos').send({ title: plannedDate, plannedDate }).expect(201)).body as Todo);
        }
        expect(created.map((todo) => todo.plannedDate)).toEqual(dates);
        const listed = (await request(server).get('/api/todos').expect(200)).body as Todo[];
        expect(listed).toEqual(created);
        for (const todo of listed) {
          expect(todo.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
        }
        for (const [index, date] of dates.entries()) {
          await request(server).get('/api/todos').query({ from: date, to: date }).expect(200).expect([created[index]]);
        }
      },
    );
  });

  describe('CA-10: entradas que o banco não aceita', () => {
    const NUL = 'a\u0000b';
    const TITLE_MESSAGE = 'title é obrigatório e deve ter de 1 a 200 caracteres';
    const DESCRIPTION_MESSAGE = 'description deve ser texto de até 50.000 caracteres';

    it('CA-10: id acima do inteiro do banco dá 404 Tarefa não encontrada', async () => {
      app = await startApp();
      const response = await request(app.getHttpServer()).patch('/api/todos/2147483648').send({ done: true }).expect(404);
      expect(response.body).toEqual({ statusCode: 404, message: 'Tarefa não encontrada', error: 'Not Found' });
    });

    it('CA-10: NUL no título ou na descrição dá 400 com a mensagem do campo, em POST e PATCH', async () => {
      app = await startApp();
      const server = app.getHttpServer();
      const todo = (await request(server).post('/api/todos').send({ title: 'ok', plannedDate: '2026-01-01' }).expect(201)).body as Todo;

      const post = (body: object) => request(server).post('/api/todos').send(body);
      const patch = (body: object) => request(server).patch(`/api/todos/${todo.id}`).send(body);
      expect((await post({ title: NUL, plannedDate: '2026-01-01' }).expect(400)).body.message).toBe(TITLE_MESSAGE);
      expect((await post({ title: 'ok', plannedDate: '2026-01-01', description: NUL }).expect(400)).body.message).toBe(DESCRIPTION_MESSAGE);
      expect((await patch({ title: NUL }).expect(400)).body.message).toBe(TITLE_MESSAGE);
      expect((await patch({ description: NUL }).expect(400)).body.message).toBe(DESCRIPTION_MESSAGE);
      await request(server).get('/api/todos').expect(200).expect([todo]);
    });
  });
});
