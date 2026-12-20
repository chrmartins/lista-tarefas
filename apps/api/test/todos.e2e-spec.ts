import pg from 'pg';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Todo } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { iniciarComSessao } from './support/auth.js';
import { resetTodos } from './support/db.js';

const VALIDATION_ERROR = {
  statusCode: 400,
  message: 'title é obrigatório e deve ter de 1 a 200 caracteres',
  error: 'Bad Request',
};

describe('/api/todos (aceite, issue #4)', () => {
  let app: INestApplication;

  // Uma instância nova da api por teste, sobre o banco de teste esvaziado
  // (tabela limpa e id de volta a 1).
  beforeEach(async () => {
    await resetTodos();
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await iniciarComSessao(app);
  });

  afterEach(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();
  const listTodos = async () => (await request(server()).get('/api/todos').expect(200)).body as Todo[];

  describe('GET /api/todos', () => {
    it('CA-3: lista tudo ou somente datas dentro do intervalo inclusivo e preserva dados em erros', async () => {
      const todos: Todo[] = [];
      for (const plannedDate of ['2026-01-09', '2026-01-10', '2026-01-15', '2026-01-20', '2026-01-21']) {
        todos.push((await request(server()).post('/api/todos').send({ title: plannedDate, plannedDate }).expect(201)).body as Todo);
      }
      expect(await listTodos()).toEqual(todos);
      await request(server()).get('/api/todos').query({ from: '2026-01-10', to: '2026-01-20' })
        .expect(200).expect(todos.slice(1, 4));
      await request(server()).get('/api/todos').query({ from: '2026-01-15', to: '2026-01-15' })
        .expect(200).expect([todos[2]]);
      await request(server()).get('/api/todos').query({ from: '2027-01-01', to: '2027-01-02' })
        .expect(200).expect([]);
      for (const query of [
        { from: '2026-01-01' }, { to: '2026-01-01' },
        { from: '', to: '2026-01-01' }, { from: '2026-1-01', to: '2026-01-01' },
        { from: '2026-02-29', to: '2026-03-01' }, { from: '2026-01-02', to: '2026-01-01' },
        { from: ['2026-01-01', '2026-01-02'], to: '2026-01-03' },
      ]) {
        await request(server()).get('/api/todos').query(query).expect(400);
        expect(await listTodos()).toEqual(todos);
      }
    });

    it('com a api recém-iniciada retorna 200 e []', async () => {
      await request(server()).get('/api/todos').expect(200).expect([]);
    });

    it('lista as tarefas na ordem de criação', async () => {
      await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(201);
      await request(server()).post('/api/todos').send({ title: 'B', plannedDate: '2026-01-01' }).expect(201);

      const todos = await listTodos();

      expect(todos.map((t) => t.title)).toEqual(['A', 'B']);
      expect(todos.map((t) => t.id)).toEqual([1, 2]);
    });
  });

  describe('POST /api/todos', () => {
    it('CA-8: rejeita data omitida sem alterar tarefas nem consumir id', async () => {
      const first = (await request(server()).post('/api/todos')
        .send({ title: 'Existente', plannedDate: '2026-01-01' }).expect(201)).body as Todo;
      await request(server()).post('/api/todos').send({ title: 'Sem data' }).expect(400);
      expect(await listTodos()).toEqual([first]);
      const next = (await request(server()).post('/api/todos')
        .send({ title: 'Próxima', plannedDate: '2026-01-02' }).expect(201)).body as Todo;
      expect(next.id).toBe(first.id + 1);
      expect(await listTodos()).toEqual([first, next]);
    });

    it('CA-2: cria com data explícita ou fallback UTC e prioridade padrão ou informada', async () => {
      const explicit = (await request(server()).post('/api/todos')
        .send({ title: 'Agenda', plannedDate: '2024-02-29', priority: 'alta' }).expect(201)).body as Todo;
      const legacy = (await request(server()).post('/api/todos')
        .send({ title: 'Legado', plannedDate: '2026-03-01' }).expect(201)).body as Todo;
      const defaultPriority = (await request(server()).post('/api/todos')
        .send({ title: 'Padrão', plannedDate: '2026-03-01' }).expect(201)).body as Todo;
      expect(explicit.plannedDate).toBe('2024-02-29');
      expect(explicit.priority).toBe('alta');
      expect(legacy.plannedDate).toBe('2026-03-01');
      expect(legacy.priority).toBe('media');
      expect(defaultPriority.plannedDate).toBe('2026-03-01');
      expect(defaultPriority.priority).toBe('media');
      await request(server()).post('/api/todos')
        .send({ title: 'Inválida', plannedDate: '2026-03-01', priority: 'urgente' }).expect(400);
      expect(await listTodos()).toEqual([explicit, legacy, defaultPriority]);
      const next = (await request(server()).post('/api/todos')
        .send({ title: 'Próxima', plannedDate: '2026-03-02', priority: 'baixa' }).expect(201)).body as Todo;
      expect(next.id).toBe(defaultPriority.id + 1);
      expect(next.priority).toBe('baixa');
      expect(await listTodos()).toEqual([explicit, legacy, defaultPriority, next]);
    });

    it('CA-5: rejeita datas inválidas sem mutação nem consumo de id e aceita omissão', async () => {
      const first = (await request(server()).post('/api/todos')
        .send({ title: 'Existente', plannedDate: '2026-01-01' }).expect(201)).body as Todo;
      for (const plannedDate of ['', '2026-1-01', '2026-02-29', '2026-04-31', null]) {
        await request(server()).post('/api/todos').send({ title: 'Inválida', plannedDate }).expect(400);
        expect(await listTodos()).toEqual([first]);
      }
      const legacy = (await request(server()).post('/api/todos').send({ title: 'Legado', plannedDate: '2026-01-02' }).expect(201)).body as Todo;
      expect(legacy.id).toBe(first.id + 1);
      expect(legacy.plannedDate).toBe('2026-01-02');
      expect(await listTodos()).toEqual([first, legacy]);
    });

    it('cria a tarefa com title aparado, done false e createdAt em ISO', async () => {
      const before = Date.now();

      const res = await request(server())
        .post('/api/todos')
        .send({ title: '  Comprar pão  ', plannedDate: '2026-01-01' })
        .expect(201);

      const todo = res.body as Todo;
      expect(todo).toEqual({
        id: 1,
        title: 'Comprar pão',
        done: false,
        createdAt: expect.any(String),
        plannedDate: '2026-01-01',
        priority: 'media',
      });
      expect(new Date(todo.createdAt).toISOString()).toBe(todo.createdAt);
      expect(new Date(todo.createdAt).getTime()).toBeGreaterThanOrEqual(before - 1000);
      expect(await listTodos()).toEqual([todo]);
    });

    it('aceita title com exatamente 200 caracteres', async () => {
      const title = 'a'.repeat(200);

      const res = await request(server()).post('/api/todos').send({ title, plannedDate: '2026-01-01' }).expect(201);

      expect((res.body as Todo).title).toBe(title);
      expect(await listTodos()).toHaveLength(1);
    });

    it('conta o limite depois do trim (200 caracteres com espaços nas pontas é aceito)', async () => {
      const res = await request(server())
        .post('/api/todos')
        .send({ title: `  ${'a'.repeat(200)}  `, plannedDate: '2026-01-01' })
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

        const res = await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(201);

        expect((res.body as Todo).id).toBe(1);
      });

      it('CA-2: POST inválido preserva tarefas preexistentes e não consome id', async () => {
        const first = (await request(server()).post('/api/todos').send({ title: 'Primeira', plannedDate: '2026-01-01' }).expect(201)).body as Todo;
        const second = (await request(server()).post('/api/todos').send({ title: 'Segunda', plannedDate: '2026-01-01' }).expect(201)).body as Todo;
        const completed = { ...first, done: true };
        await request(server()).patch(`/api/todos/${first.id}`).send({ done: true }).expect(200).expect(completed);
        const before = [completed, second];
        expect(await listTodos()).toEqual(before);

        await request(server()).post('/api/todos').send({ title: '   ' }).expect(400).expect(VALIDATION_ERROR);
        expect(await listTodos()).toEqual(before);

        const next = (await request(server()).post('/api/todos').send({ title: 'Terceira', plannedDate: '2026-01-01' }).expect(201)).body as Todo;
        expect(next.id).toBe(second.id + 1);
        expect(await listTodos()).toEqual([...before, next]);
      });

      describe('PATCH /api/todos/:id', () => {
        it('CA-4: altera prioridade e conclusão isoladamente e não sofre mutações em falhas', async () => {
          const original = (await request(server()).post('/api/todos')
            .send({ title: 'A', plannedDate: '2026-03-05', priority: 'baixa' }).expect(201)).body as Todo;
          const other = (await request(server()).post('/api/todos')
            .send({ title: 'B', plannedDate: '2026-03-06' }).expect(201)).body as Todo;
          const prioritized = { ...original, priority: 'alta' };
          await request(server()).patch(`/api/todos/${original.id}`).send({ priority: 'alta' }).expect(200).expect(prioritized);
          const completed = { ...prioritized, done: true };
          await request(server()).patch(`/api/todos/${original.id}`).send({ done: true }).expect(200).expect(completed);
          const before = [completed, other];
          expect(await listTodos()).toEqual(before);
          for (const { id, body, status } of [
            { id: '1', body: { priority: 'média' }, status: 400 },
            { id: '1', body: { priority: null }, status: 400 },
            { id: '1', body: { done: true, priority: 'baixa' }, status: 400 },
            { id: '1', body: { done: false, title: 'Alterado' }, status: 400 },
            { id: '1', body: {}, status: 400 },
            { id: 'abc', body: { priority: 'baixa' }, status: 400 },
            { id: '999', body: { priority: 'baixa' }, status: 404 },
          ]) {
            await request(server()).patch(`/api/todos/${id}`).send(body).expect(status);
            expect(await listTodos()).toEqual(before);
          }
        });

        it('CA-2: PATCH prioriza id inválido, depois corpo inválido e por último id inexistente', async () => {
          const original = (await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(201)).body as Todo;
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
          const original = (await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(201)).body as Todo;
          const expected = { ...original, done: true };
          await request(server()).patch(`/api/todos/${original.id}`).send({ done: true }).expect(200).expect(expected);
          expect(await listTodos()).toEqual([expected]);
        });

        it('CA-2: reabre uma tarefa concluída e o GET posterior mantém o estado pendente', async () => {
          const original = (await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(201)).body as Todo;
          await request(server()).patch(`/api/todos/${original.id}`).send({ done: true }).expect(200);
          await request(server()).patch(`/api/todos/${original.id}`).send({ done: false }).expect(200).expect(original);
          expect(await listTodos()).toEqual([original]);
        });

        it('CA-3: rejeita done ausente ou não booleano sem alterar o estado', async () => {
          await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(201);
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
          await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(201);
          const before = await listTodos();
          for (const id of ['abc', '0', '-1', '1.5', '1e0', '9007199254740992']) {
            await request(server()).patch(`/api/todos/${id}`).send({ done: true }).expect(400);
            expect(await listTodos()).toEqual(before);
          }
        });

        it('CA-5: retorna 404 para identificador positivo inexistente sem alterar tarefas', async () => {
          await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-01-01' }).expect(201);
          const before = await listTodos();
          await request(server()).patch('/api/todos/999').send({ done: true }).expect(404);
          expect(await listTodos()).toEqual(before);
        });
      });
    });
  });

  describe('DELETE /api/todos/:id', () => {
    const create = async (title: string) =>
      (await request(server()).post('/api/todos').send({ title, plannedDate: '2026-04-01' }).expect(201)).body as Todo;
    const NOT_FOUND = { statusCode: 404, message: 'Tarefa não encontrada', error: 'Not Found' };

    it('CA-1: DELETE remove só a tarefa pedida, responde 204 sem corpo e não reaproveita o id', async () => {
      const first = await create('A');
      const second = await create('B');
      const response = await request(server()).delete(`/api/todos/${first.id}`).expect(204);
      expect(response.text).toBe('');
      expect(response.body).toEqual({});
      expect(await listTodos()).toEqual([second]);
      expect((await create('C')).id).toBe(second.id + 1);
    });

    it('CA-2: DELETE com id inválido responde 400 e nada some', async () => {
      await create('A');
      const before = await listTodos();
      for (const id of ['abc', '0', '-1', '1.5', '1e3']) {
        await request(server()).delete(`/api/todos/${id}`).expect(400)
          .expect({ statusCode: 400, message: 'id deve ser um inteiro positivo', error: 'Bad Request' });
      }
      expect(await listTodos()).toEqual(before);
    });

    it('CA-3: DELETE de id inexistente, acima de 2147483647 ou já excluído responde 404 e nada some', async () => {
      const first = await create('A');
      const second = await create('B');
      await request(server()).delete('/api/todos/999').expect(404).expect(NOT_FOUND);
      await request(server()).delete('/api/todos/2147483648').expect(404).expect(NOT_FOUND);
      await request(server()).delete(`/api/todos/${first.id}`).expect(204);
      await request(server()).delete(`/api/todos/${first.id}`).expect(404).expect(NOT_FOUND);
      expect(await listTodos()).toEqual([second]);
    });
  });

  describe('exclusão lógica e restore (TESTE-10)', () => {
    const create = async (extra: object = {}) =>
      (await request(server()).post('/api/todos').send({ title: 'A', plannedDate: '2026-04-01', ...extra }).expect(201)).body as Todo;
    const NOT_FOUND = { statusCode: 404, message: 'Tarefa não encontrada', error: 'Not Found' };
    const del = (id: number | string) => request(server()).delete(`/api/todos/${id}`);
    const restore = (id: number | string) => request(server()).post(`/api/todos/${id}/restore`);
    const withDb = async <T,>(fn: (client: pg.Client) => Promise<T>): Promise<T> => {
      const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
      await client.connect();
      try {
        return await fn(client);
      } finally {
        await client.end();
      }
    };
    const rowOf = (id: number) =>
      withDb(async (c) => (await c.query(`SELECT * FROM "Todo" WHERE id = $1`, [id])).rows[0] as { deletedAt: Date | null } | undefined);
    const deletedSecondsAgo = (id: number, seconds: number) =>
      withDb((c) => c.query(`UPDATE "Todo" SET "deletedAt" = now() - ($2 || ' seconds')::interval WHERE id = $1`, [id, String(seconds)]));

    it('CA-1: DELETE marca deletedAt, esconde a tarefa de todas as leituras e do PATCH e não reaproveita o id', async () => {
      const first = await create({ title: 'A' });
      const second = await create({ title: 'B' });
      const response = await del(first.id).expect(204);
      expect(response.text).toBe('');
      expect((await rowOf(first.id))?.deletedAt).toBeInstanceOf(Date);
      expect(await listTodos()).toEqual([second]);
      const ranged = await request(server()).get('/api/todos?from=2026-04-01&to=2026-04-30').expect(200);
      expect(ranged.body).toEqual([second]);
      await request(server()).patch(`/api/todos/${first.id}`).send({ done: true }).expect(404).expect(NOT_FOUND);
      expect((await rowOf(second.id))?.deletedAt).toBeNull();
      expect((await create({ title: 'C' })).id).toBe(second.id + 1);
    });

    it('CA-2: DELETE inválido dá 400, inexistente ou já excluído dá 404 e o segundo DELETE não muda o deletedAt', async () => {
      const first = await create({ title: 'A' });
      const other = await create({ title: 'B' });
      for (const id of ['abc', '0', '-1', '1.5', '1e3']) {
        await del(id).expect(400).expect({ statusCode: 400, message: 'id deve ser um inteiro positivo', error: 'Bad Request' });
      }
      await del('999').expect(404).expect(NOT_FOUND);
      await del('2147483648').expect(404).expect(NOT_FOUND);
      await del(first.id).expect(204);
      const stamp = (await rowOf(first.id))?.deletedAt;
      await del(first.id).expect(404).expect(NOT_FOUND);
      expect((await rowOf(first.id))?.deletedAt).toEqual(stamp);
      expect(await listTodos()).toEqual([other]);
    });

    it('CA-3: restore devolve a tarefa idêntica, com deletedAt nulo e na mesma posição', async () => {
      await create({ title: 'antes' });
      const original = await create({ title: 'M', description: 'detalhe', priority: 'alta' });
      await request(server()).patch(`/api/todos/${original.id}`).send({ done: true }).expect(200);
      const before = (await listTodos()).find((t) => t.id === original.id)!;
      await create({ title: 'depois' });
      const ordered = (await listTodos()).map((t) => t.id);
      await del(original.id).expect(204);
      const response = await restore(original.id).expect(200);
      expect(response.body).toEqual(before);
      expect(before).toMatchObject({ description: 'detalhe', priority: 'alta', done: true });
      expect((await rowOf(original.id))?.deletedAt).toBeNull();
      expect((await listTodos()).map((t) => t.id)).toEqual(ordered);
    });

    it('CA-4: restore recusa id inválido (400), inexistente (404), ativa ou repetida (409) e vencida (410)', async () => {
      const active = await create({ title: 'A' });
      for (const id of ['abc', '0', '-1', '1.5', '1e3']) {
        await restore(id).expect(400).expect({ statusCode: 400, message: 'id deve ser um inteiro positivo', error: 'Bad Request' });
      }
      await restore('999').expect(404).expect(NOT_FOUND);
      await restore('2147483648').expect(404).expect(NOT_FOUND);
      const CONFLICT = { statusCode: 409, message: 'A tarefa não está excluída.', error: 'Conflict' };
      await restore(active.id).expect(409).expect(CONFLICT);

      await del(active.id).expect(204);
      await restore(active.id).expect(200);
      await restore(active.id).expect(409).expect(CONFLICT);

      await del(active.id).expect(204);
      const results = await Promise.all([restore(active.id), restore(active.id)]);
      expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([200, 409]);

      const old = await create({ title: 'velha' });
      await del(old.id).expect(204);
      await deletedSecondsAgo(old.id, 61);
      await restore(old.id).expect(410)
        .expect({ statusCode: 410, message: 'O prazo para desfazer a exclusão acabou.', error: 'Gone' });
      expect(await listTodos()).toEqual([expect.objectContaining({ id: active.id })]);
    });

    describe('CA-5: purga oportunista das vencidas', () => {
      const setup = async () => {
        const expired = await create({ title: 'vencida' });
        const recent = await create({ title: 'recente' });
        await del(expired.id).expect(204);
        await del(recent.id).expect(204);
        await deletedSecondsAgo(expired.id, 61);
        await deletedSecondsAgo(recent.id, 5);
        return { expired, recent };
      };

      it('CA-5: o DELETE sozinho é o gatilho da purga', async () => {
        const first = await create({ title: 'x' });
        const expired = await create({ title: 'vencida' });
        const recent = await create({ title: 'recente' });
        await del(expired.id).expect(204);
        await del(recent.id).expect(204);
        await deletedSecondsAgo(expired.id, 61);
        await deletedSecondsAgo(recent.id, 5);
        expect(await rowOf(expired.id)).toBeDefined();
        await del(first.id).expect(204);
        expect(await rowOf(expired.id)).toBeUndefined();
        await restore(expired.id).expect(404).expect(NOT_FOUND);
        await restore(recent.id).expect(200);
      });

      it('CA-5: o POST é o gatilho da purga', async () => {
        const { expired, recent } = await setup();
        expect(await rowOf(expired.id)).toBeDefined();
        await create({ title: 'nova' });
        expect(await rowOf(expired.id)).toBeUndefined();
        await restore(expired.id).expect(404).expect(NOT_FOUND);
        await restore(recent.id).expect(200);
      });

      it('CA-5: o restore da recente apaga a vencida sem apagar a restaurada', async () => {
        const { expired, recent } = await setup();
        expect(await rowOf(expired.id)).toBeDefined();
        const response = await restore(recent.id).expect(200);
        expect(response.body.id).toBe(recent.id);
        expect(await rowOf(expired.id)).toBeUndefined();
        expect(await listTodos()).toEqual([response.body]);
      });

      it('CA-5: restore da própria vencida dá 410 na primeira vez e 404 depois', async () => {
        const { expired, recent } = await setup();
        await restore(expired.id).expect(410);
        expect(await rowOf(expired.id)).toBeUndefined();
        await restore(expired.id).expect(404).expect(NOT_FOUND);
        await restore(recent.id).expect(200);
      });
    });
  });

  describe('descrição e edição completa', () => {
    const post = (body: object) => request(server()).post('/api/todos').send(body);
    const patch = (id: number | string, body: unknown) => request(server()).patch(`/api/todos/${id}`).send(body as object);
    const create = async (extra: object = {}) =>
      (await post({ title: 'A', plannedDate: '2026-04-01', ...extra }).expect(201)).body as Todo;
    const msg = (message: string) => ({ statusCode: 400, message, error: 'Bad Request' });
    const DESC = 'description deve ser texto de até 50.000 caracteres';

    it('CA-1: POST guarda a descrição aparada e omite a chave quando vazia ou ausente', async () => {
      const withText = await create({ description: '  olá https://x.com  ' });
      expect(withText.description).toBe('olá https://x.com');
      for (const extra of [{ description: '' }, { description: '   ' }, {}]) {
        expect('description' in (await create(extra))).toBe(false);
      }
      expect(await listTodos()).toEqual(expect.arrayContaining([withText]));
      const max = await create({ description: ` ${'a'.repeat(50000)} ` });
      expect(max.description).toHaveLength(50000);
    });

    it('CA-1: POST recusa 50.001 caracteres e não texto com 400, sem consumir id nem criar tarefa', async () => {
      const first = await create();
      const before = await listTodos();
      await post({ title: 'B', plannedDate: '2026-04-01', description: 'a'.repeat(50001) }).expect(400).expect(msg(DESC));
      for (const description of [1, null, {}]) {
        await post({ title: 'B', plannedDate: '2026-04-01', description }).expect(400).expect(msg(DESC));
      }
      expect(await listTodos()).toEqual(before);
      expect((await create()).id).toBe(first.id + 1);
    });

    it('CA-2: PATCH aplica um campo ou os quatro e o GET confere', async () => {
      const original = await create({ description: 'antes' });
      const other = await create();
      const one = { ...original, title: 'Novo' };
      await patch(original.id, { title: '  Novo  ' }).expect(200).expect(one);
      const all = { ...one, title: 'Tudo', plannedDate: '2026-05-06', priority: 'alta', description: 'depois' };
      await patch(original.id, { title: 'Tudo', plannedDate: '2026-05-06', priority: 'alta', description: ' depois ' }).expect(200).expect(all);
      expect(await listTodos()).toEqual([all, other]);
      const done = { ...all, done: true };
      await patch(original.id, { done: true }).expect(200).expect(done);
      const dated = { ...done, plannedDate: '2026-06-07' };
      await patch(original.id, { plannedDate: '2026-06-07' }).expect(200).expect(dated);
      expect(dated.createdAt).toBe(original.createdAt);
      expect(await listTodos()).toEqual([dated, other]);
    });

    it('CA-2: PATCH segue as regras da criação para título, data e prioridade', async () => {
      const todo = await create();
      await patch(todo.id, { title: 'a'.repeat(200) }).expect(200);
      await patch(todo.id, { plannedDate: '2024-02-29' }).expect(200);
      for (const priority of ['alta', 'media', 'baixa']) {
        await patch(todo.id, { priority }).expect(200).expect((res) => expect(res.body.priority).toBe(priority));
      }
    });

    it('CA-3: PATCH com descrição vazia ou só espaços remove a chave; com texto substitui', async () => {
      const todo = await create({ description: 'um' });
      for (const empty of ['', '   ']) {
        await patch(todo.id, { description: 'dois' }).expect(200).expect((res) => expect(res.body.description).toBe('dois'));
        const res = await patch(todo.id, { description: empty }).expect(200);
        expect('description' in res.body).toBe(false);
        expect(Object.keys((await listTodos())[0])).not.toContain('description');
      }
      await patch(todo.id, { description: ' novo ' }).expect(200);
      expect((await listTodos())[0].description).toBe('novo');
    });

    it('CA-4: PATCH inválido devolve 400 com a mensagem do campo e não altera nada', async () => {
      const todo = await create({ description: 'd' });
      const before = await listTodos();
      const TITLE = 'title é obrigatório e deve ter de 1 a 200 caracteres';
      const PRIO = 'plannedDate ou priority inválida';
      for (const [body, message] of [
        [{}, 'done é obrigatório e deve ser booleano'],
        [{ extra: 1 }, 'done é obrigatório e deve ser booleano'],
        [{ title: 'ok', extra: 1 }, 'corpo inválido'],
        [{ done: true, title: 'ok' }, 'corpo inválido'],
        [{ done: true, description: 'x' }, 'corpo inválido'],
        [{ title: '' }, TITLE],
        [{ title: 'a'.repeat(201) }, TITLE],
        [{ title: 'ok', priority: 'alta', plannedDate: '2026-02-30' }, PRIO],
        [{ plannedDate: '2026-02-30' }, PRIO],
        [{ priority: 'x' }, PRIO],
        [{ title: 'ok', description: 'a'.repeat(50001) }, DESC],
        [{ description: 1 }, DESC],
        [{ description: null }, DESC],
        [{ title: '', description: 1 }, TITLE],
      ] as [unknown, string][]) {
        await patch(todo.id, body).expect(400).expect(msg(message));
        expect(await listTodos()).toEqual(before);
      }
    });

    it('CA-5: PATCH { done } sozinho alterna a conclusão e { done, title } é recusado', async () => {
      const todo = await create();
      await patch(todo.id, { done: true }).expect(200).expect({ ...todo, done: true });
      await patch(todo.id, { done: false }).expect(200).expect(todo);
      await patch(todo.id, { done: true, title: 'X' }).expect(400);
      await patch('abc', {}).expect(400).expect(msg('id deve ser um inteiro positivo'));
      await patch(999, { title: 'X' }).expect(404);
      expect(await listTodos()).toEqual([todo]);
    });
  });

  describe('GET /api/todos/search (TESTE-11)', () => {
    type Seed = { title: string; plannedDate?: string; priority?: string; description?: string; done?: boolean };
    const seed = async (input: Seed): Promise<Todo> => {
      const { done, ...body } = input;
      const created = (await request(server()).post('/api/todos')
        .send({ plannedDate: '2026-01-01', ...body }).expect(201)).body as Todo;
      if (done) await request(server()).patch(`/api/todos/${created.id}`).send({ done: true }).expect(200);
      return { ...created, done: Boolean(done) };
    };
    const search = (query: Record<string, unknown>) => request(server()).get('/api/todos/search').query(query);
    const titles = (body: { items: Todo[] }) => body.items.map((t) => t.title).sort();
    const Q_MSG = { statusCode: 400, message: 'q deve ser um texto de 1 a 200 caracteres', error: 'Bad Request' };

    it('CA-1: acha por título ou descrição sem diferenciar caixa nem acentos, sem excluídas, e o resto da API segue igual', async () => {
      const a = await seed({ title: 'Ação urgente' });
      const b = await seed({ title: 'Outra', description: 'fazer a AÇÃO depois' });
      await seed({ title: 'Nada a ver' });
      const gone = await seed({ title: 'Ação excluída' });
      await request(server()).delete(`/api/todos/${gone.id}`).expect(204);

      for (const q of ['acao', 'AÇÃO', 'açao']) {
        const body = (await search({ q }).expect(200)).body as { items: Todo[]; total: number };
        expect(titles(body)).toEqual(['Ação urgente', 'Outra']);
        expect(body.total).toBe(2);
      }
      expect(titles((await search({ q: 'depois' }).expect(200)).body)).toEqual(['Outra']);

      const all = (await request(server()).get('/api/todos').expect(200)).body as Todo[];
      expect(all.map((t) => t.title)).toEqual(['Ação urgente', 'Outra', 'Nada a ver']);
      expect((await request(server()).get('/api/todos').query({ q: 'acao' }).expect(200)).body).toEqual(all);

      await request(server()).patch(`/api/todos/${a.id}`).send({ done: true }).expect(200);
      await request(server()).delete(`/api/todos/${b.id}`).expect(204);
      await request(server()).post(`/api/todos/${b.id}/restore`).expect(200);
    });

    it('CA-2: %, _ e \\ valem como texto literal e o texto é aparado', async () => {
      await seed({ title: 'Desconto 100% hoje' });
      await seed({ title: 'Valor 1000 reais' });
      await seed({ title: 'campo a_b' });
      await seed({ title: 'campo axb' });
      await seed({ title: 'pasta c:\\dir' });
      await seed({ title: 'pasta c:xdir' });
      expect(titles((await search({ q: '100%' }).expect(200)).body)).toEqual(['Desconto 100% hoje']);
      expect(titles((await search({ q: 'a_b' }).expect(200)).body)).toEqual(['campo a_b']);
      expect(titles((await search({ q: 'c:\\d' }).expect(200)).body)).toEqual(['pasta c:\\dir']);
      expect(titles((await search({ q: '   reais  ' }).expect(200)).body)).toEqual(['Valor 1000 reais']);
    });

    it('CA-3: status e priority filtram no servidor, juntos em E, e o total conta só as filtradas', async () => {
      await seed({ title: 'x1', priority: 'alta' });
      await seed({ title: 'x2', priority: 'baixa' });
      await seed({ title: 'x3', priority: 'alta', done: true });
      await seed({ title: 'x4', priority: 'media', done: true });
      const run = async (query: Record<string, string>) => (await search({ q: 'x', ...query }).expect(200)).body as { items: Todo[]; total: number };
      let body = await run({});
      expect([titles(body), body.total]).toEqual([['x1', 'x2', 'x3', 'x4'], 4]);
      body = await run({ status: 'pendentes' });
      expect([titles(body), body.total]).toEqual([['x1', 'x2'], 2]);
      body = await run({ status: 'concluidas' });
      expect([titles(body), body.total]).toEqual([['x3', 'x4'], 2]);
      body = await run({ priority: 'alta' });
      expect([titles(body), body.total]).toEqual([['x1', 'x3'], 2]);
      body = await run({ status: 'concluidas', priority: 'alta' });
      expect([titles(body), body.total]).toEqual([['x3'], 1]);
    });

    it('CA-4: 50 itens por data e id decrescentes, total pós-filtro, poucos e nenhum', async () => {
      const ids: { id: number; plannedDate: string }[] = [];
      for (let i = 0; i < 53; i += 1) {
        const plannedDate = `2026-02-${String((i % 10) + 1).padStart(2, '0')}`;
        const t = await seed({ title: `busca ${i}`, plannedDate, priority: i < 3 ? 'baixa' : 'media' });
        ids.push({ id: t.id, plannedDate });
      }
      const expected = [...ids].sort((x, y) => (x.plannedDate === y.plannedDate ? y.id - x.id : y.plannedDate.localeCompare(x.plannedDate)));
      let body = (await search({ q: 'busca' }).expect(200)).body as { items: Todo[]; total: number };
      expect(body.total).toBe(53);
      expect(body.items.map((t) => t.id)).toEqual(expected.slice(0, 50).map((t) => t.id));

      body = (await search({ q: 'busca', priority: 'media' }).expect(200)).body;
      expect(body.total).toBe(50);
      expect(body.items).toHaveLength(50);
      body = (await search({ q: 'busca', priority: 'baixa' }).expect(200)).body;
      expect([body.items.length, body.total]).toEqual([3, 3]);
      await search({ q: 'inexistente' }).expect(200).expect({ items: [], total: 0 });
    });

    it('CA-5: valida q, status e priority (400), aceita 200 caracteres e ignora o que não conhece', async () => {
      await seed({ title: 'abc' });
      for (const query of [
        {}, { q: '' }, { q: '   ' }, { q: 'a'.repeat(201) }, { q: ['a', 'b'] },
        { q: 'a', status: 'todas', priority: 'x' },
      ].slice(0, 5)) {
        await search(query).expect(400).expect(Q_MSG);
      }
      for (const status of ['todas', '', ['pendentes', 'concluidas']]) {
        await search({ q: 'abc', status }).expect(400)
          .expect({ statusCode: 400, message: 'status deve ser pendentes ou concluidas', error: 'Bad Request' });
      }
      for (const priority of ['x', '', ['alta', 'baixa']]) {
        await search({ q: 'abc', priority }).expect(400)
          .expect({ statusCode: 400, message: 'priority deve ser alta, media ou baixa', error: 'Bad Request' });
      }
      await search({ q: 'abc', status: 'todas', priority: 'x' }).expect(400)
        .expect({ statusCode: 400, message: 'status deve ser pendentes ou concluidas', error: 'Bad Request' });
      await search({ q: 'a'.repeat(200) }).expect(200).expect({ items: [], total: 0 });
      const ignored = (await search({ q: 'abc', from: 'lixo', to: '2000-01-01', outro: '1' }).expect(200)).body as { total: number };
      expect(ignored.total).toBe(1);
    });
  });
});
