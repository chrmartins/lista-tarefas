import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Todo } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

const VALIDATION_ERROR = {
  statusCode: 400,
  message: 'title é obrigatório e deve ter de 1 a 200 caracteres',
  error: 'Bad Request',
};

describe('/api/todos (aceite, issue #4)', () => {
  let app: INestApplication;

  // Uma instância nova da api por teste: os dados ficam em memória, então o
  // estado precisa viver na instância do Nest (provider), não em variável de módulo.
  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();
  const listTodos = async () => (await request(server()).get('/api/todos').expect(200)).body as Todo[];

  describe('GET /api/todos', () => {
    it('com a api recém-iniciada retorna 200 e []', async () => {
      await request(server()).get('/api/todos').expect(200).expect([]);
    });

    it('lista as tarefas na ordem de criação', async () => {
      await request(server()).post('/api/todos').send({ title: 'A' }).expect(201);
      await request(server()).post('/api/todos').send({ title: 'B' }).expect(201);

      const todos = await listTodos();

      expect(todos.map((t) => t.title)).toEqual(['A', 'B']);
      expect(todos.map((t) => t.id)).toEqual([1, 2]);
    });
  });

  describe('POST /api/todos', () => {
    it('cria a tarefa com title aparado, done false e createdAt em ISO', async () => {
      const before = Date.now();

      const res = await request(server())
        .post('/api/todos')
        .send({ title: '  Comprar pão  ' })
        .expect(201);

      const todo = res.body as Todo;
      expect(todo).toEqual({
        id: 1,
        title: 'Comprar pão',
        done: false,
        createdAt: expect.any(String),
      });
      expect(new Date(todo.createdAt).toISOString()).toBe(todo.createdAt);
      expect(new Date(todo.createdAt).getTime()).toBeGreaterThanOrEqual(before - 1000);
      expect(await listTodos()).toEqual([todo]);
    });

    it('aceita title com exatamente 200 caracteres', async () => {
      const title = 'a'.repeat(200);

      const res = await request(server()).post('/api/todos').send({ title }).expect(201);

      expect((res.body as Todo).title).toBe(title);
      expect(await listTodos()).toHaveLength(1);
    });

    it('conta o limite depois do trim (200 caracteres com espaços nas pontas é aceito)', async () => {
      const res = await request(server())
        .post('/api/todos')
        .send({ title: `  ${'a'.repeat(200)}  ` })
        .expect(201);

      expect((res.body as Todo).title).toBe('a'.repeat(200));
    });

    describe('validação: responde 400 com o corpo do contrato e não cria nada', () => {
      const invalid: Array<[string, unknown]> = [
        ['title ausente', {}],
        ['title null', { title: null }],
        ['title número', { title: 123 }],
        ['title booleano', { title: true }],
        ['title array', { title: ['a'] }],
        ['title objeto', { title: { a: 1 } }],
        ['title vazio', { title: '' }],
        ['title só com espaços', { title: '   ' }],
        ['title só com tab e quebra de linha', { title: '\t\n ' }],
        ['title com 201 caracteres', { title: 'a'.repeat(201) }],
        ['title com 201 caracteres e espaços nas pontas', { title: ` ${'a'.repeat(201)} ` }],
      ];

      it.each(invalid)('%s', async (_name, body) => {
        await request(server()).post('/api/todos').send(body as object).expect(400).expect(VALIDATION_ERROR);

        expect(await listTodos()).toEqual([]);
      });

      it('sem corpo', async () => {
        await request(server()).post('/api/todos').expect(400).expect(VALIDATION_ERROR);

        expect(await listTodos()).toEqual([]);
      });

      it('um POST inválido não consome o id: a próxima tarefa criada recebe o id 1', async () => {
        await request(server()).post('/api/todos').send({ title: '   ' }).expect(400);

        const res = await request(server()).post('/api/todos').send({ title: 'A' }).expect(201);

        expect((res.body as Todo).id).toBe(1);
      });

      it('CA-2: POST inválido preserva tarefas preexistentes e não consome id', async () => {
        const first = (await request(server()).post('/api/todos').send({ title: 'Primeira' }).expect(201)).body as Todo;
        const second = (await request(server()).post('/api/todos').send({ title: 'Segunda' }).expect(201)).body as Todo;
        const completed = { ...first, done: true };
        await request(server()).patch(`/api/todos/${first.id}`).send({ done: true }).expect(200).expect(completed);
        const before = [completed, second];
        expect(await listTodos()).toEqual(before);

        await request(server()).post('/api/todos').send({ title: '   ' }).expect(400).expect(VALIDATION_ERROR);
        expect(await listTodos()).toEqual(before);

        const next = (await request(server()).post('/api/todos').send({ title: 'Terceira' }).expect(201)).body as Todo;
        expect(next.id).toBe(second.id + 1);
        expect(await listTodos()).toEqual([...before, next]);
      });

      describe('PATCH /api/todos/:id', () => {
        it('CA-2: PATCH prioriza id inválido, depois corpo inválido e por último id inexistente', async () => {
          const original = (await request(server()).post('/api/todos').send({ title: 'A' }).expect(201)).body as Todo;
          const before = [original];
          const cases = [
            { id: 'abc', body: {}, status: 400, message: 'id deve ser um inteiro positivo' },
            { id: '0', body: { done: 'true' }, status: 400, message: 'id deve ser um inteiro positivo' },
            { id: '999', body: {}, status: 400, message: 'done é obrigatório e deve ser booleano' },
            { id: '999', body: { done: true }, status: 404, message: 'Tarefa não encontrada' },
          ];
          for (const { id, body, status, message } of cases) {
            await request(server()).patch(`/api/todos/${id}`).send(body).expect(status).expect({
              statusCode: status,
              message,
              error: status === 400 ? 'Bad Request' : 'Not Found',
            });
            expect(await listTodos()).toEqual(before);
          }
        });

        it('CA-1: conclui uma tarefa pendente e o GET posterior mantém a conclusão', async () => {
          const original = (await request(server()).post('/api/todos').send({ title: 'A' }).expect(201)).body as Todo;
          const expected = { ...original, done: true };
          await request(server()).patch(`/api/todos/${original.id}`).send({ done: true }).expect(200).expect(expected);
          expect(await listTodos()).toEqual([expected]);
        });

        it('CA-2: reabre uma tarefa concluída e o GET posterior mantém o estado pendente', async () => {
          const original = (await request(server()).post('/api/todos').send({ title: 'A' }).expect(201)).body as Todo;
          await request(server()).patch(`/api/todos/${original.id}`).send({ done: true }).expect(200);
          await request(server()).patch(`/api/todos/${original.id}`).send({ done: false }).expect(200).expect(original);
          expect(await listTodos()).toEqual([original]);
        });

        it('CA-3: rejeita done ausente ou não booleano sem alterar o estado', async () => {
          await request(server()).post('/api/todos').send({ title: 'A' }).expect(201);
          await request(server()).patch('/api/todos/1').send({ done: true }).expect(200);
          const before = await listTodos();
          for (const body of [{}, { done: null }, { done: 0 }, { done: 'true' }, { done: [] }, { done: {} }]) {
            await request(server()).patch('/api/todos/1').send(body).expect(400);
            expect(await listTodos()).toEqual(before);
          }
          await request(server()).patch('/api/todos/1').expect(400);
          expect(await listTodos()).toEqual(before);
        });

        it('CA-4: rejeita identificadores inválidos ou não positivos sem alterar tarefas', async () => {
          await request(server()).post('/api/todos').send({ title: 'A' }).expect(201);
          const before = await listTodos();
          for (const id of ['abc', '0', '-1', '1.5', '1e0', '9007199254740992']) {
            await request(server()).patch(`/api/todos/${id}`).send({ done: true }).expect(400);
            expect(await listTodos()).toEqual(before);
          }
        });

        it('CA-5: retorna 404 para identificador positivo inexistente sem alterar tarefas', async () => {
          await request(server()).post('/api/todos').send({ title: 'A' }).expect(201);
          const before = await listTodos();
          await request(server()).patch('/api/todos/999').send({ done: true }).expect(404);
          expect(await listTodos()).toEqual(before);
        });
      });
    });
  });
});
