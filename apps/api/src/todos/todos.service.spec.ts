import { vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { contaDeTeste } from '../../test/support/auth.js';
import { resetTodos } from '../../test/support/db.js';
import { INVALID_TITLE_MESSAGE, TodosService } from './todos.service.js';

describe('TodosService', () => {
  let prisma: PrismaService;
  let service: TodosService;
  let dona: number;

  beforeAll(() => {
    prisma = new PrismaService();
    service = new TodosService(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await resetTodos();
    dona = await contaDeTeste(prisma);
  });

  it('começa vazio', async () => {
    expect(await service.findAll(dona)).toEqual([]);
  });

  it('cria com id incremental a partir de 1, title aparado, done false e createdAt em ISO', async () => {
    const first = await service.create(dona, { title: '  A  ', plannedDate: '2026-01-01' });
    const second = await service.create(dona, { title: 'B', plannedDate: '2026-01-01' });

    expect(first).toEqual({ id: 1, title: 'A', done: false, createdAt: expect.any(String), plannedDate: '2026-01-01', priority: 'media' });
    expect(new Date(first.createdAt).toISOString()).toBe(first.createdAt);
    expect(second.id).toBe(2);
    expect((await service.findAll(dona)).map((t) => t.title)).toEqual(['A', 'B']);
  });

  it('aceita 200 caracteres e rejeita 201, contando depois do trim', async () => {
    expect((await service.create(dona, { title: ` ${'a'.repeat(200)} `, plannedDate: '2026-01-01' })).title).toHaveLength(200);
    await expect(service.create(dona, { title: 'a'.repeat(201) })).rejects.toThrow(BadRequestException);
  });

  it.each([undefined, null, {}, { title: null }, { title: 1 }, { title: ['a'] }, { title: '' }, { title: ' \t\n' }])(
    'rejeita %j com a mensagem do contrato e não consome o id',
    async (input) => {
      await expect(service.create(dona, input)).rejects.toThrow(INVALID_TITLE_MESSAGE);

      expect(await service.findAll(dona)).toEqual([]);
      expect((await service.create(dona, { title: 'ok', plannedDate: '2026-01-01' })).id).toBe(1);
    },
  );

  it('findAll devolve uma cópia (alterar o retorno não muda o estado)', async () => {
    await service.create(dona, { title: 'A', plannedDate: '2026-01-01' });
    (await service.findAll(dona)).pop();

    expect(await service.findAll(dona)).toHaveLength(1);
  });

  it('CA-3: remove recusa id inválido com 400 e id inexistente ou grande demais com 404, sem apagar nada', async () => {
    const original = await service.create(dona, { title: 'A', plannedDate: '2026-01-01' });
    for (const id of ['abc', '0', '-1', '1.5', '1e3']) {
      await expect(service.remove(dona, id)).rejects.toThrow(BadRequestException);
    }
    for (const id of ['999', '2147483648']) {
      await expect(service.remove(dona, id)).rejects.toThrow(NotFoundException);
    }
    expect(await service.findAll(dona)).toEqual([original]);
    await service.remove(dona, String(original.id));
    await expect(service.remove(dona, String(original.id))).rejects.toThrow('Tarefa não encontrada');
    expect(await service.findAll(dona)).toEqual([]);
  });

  it('CA-2: remove é exclusão lógica: a linha fica com deletedAt e o segundo remove dá 404 sem mudá-lo', async () => {
    const todo = await service.create(dona, { title: 'A', plannedDate: '2026-01-01' });
    await service.remove(dona, String(todo.id));
    const stamp = (await prisma.todo.findUnique({ where: { id: todo.id } }))?.deletedAt;
    expect(stamp).toBeInstanceOf(Date);
    await expect(service.remove(dona, String(todo.id))).rejects.toThrow(NotFoundException);
    expect((await prisma.todo.findUnique({ where: { id: todo.id } }))?.deletedAt).toEqual(stamp);
  });

  it('CA-4: update com campo inválido não altera os campos válidos do mesmo corpo', async () => {
    const original = await service.create(dona, { title: 'A', plannedDate: '2026-01-01', description: 'd' });
    const before = structuredClone(await service.findAll(dona));
    for (const body of [
      { title: 'B', priority: 'x' },
      { title: 'B', description: 1 },
      { plannedDate: '2026-02-03', title: '' },
      { description: 'novo', plannedDate: '2026-02-30' },
      { done: true, title: 'B' },
    ]) {
      await expect(service.update(dona, String(original.id), body)).rejects.toThrow(BadRequestException);
      expect(await service.findAll(dona)).toEqual(before);
    }
  });

  it('CA-8: a busca roda contagem e página numa única $transaction RepeatableRead, sem consulta fora dela', async () => {
    const queryRaw = vi.fn((..._args: unknown[]) => ({ marcador: 'consulta' }));
    const transaction = vi.fn(async (..._args: unknown[]) => [[{ total: 0n }], []]);
    const fake = { $queryRaw: queryRaw, $transaction: transaction } as unknown as PrismaService;

    await expect(new TodosService(fake).search(1, { q: 'abc' })).resolves.toEqual({ items: [], total: 0 });

    expect(transaction).toHaveBeenCalledTimes(1);
    const [queries, options] = transaction.mock.calls[0]!;
    expect(queries).toHaveLength(2);
    expect(options).toEqual({ isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    // As duas consultas foram montadas e entregues à transação; nenhuma outra existe.
    expect(queryRaw).toHaveBeenCalledTimes(2);
  });
});
