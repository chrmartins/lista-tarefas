import { BadRequestException, ConflictException, GoneException, Injectable, NotFoundException } from '@nestjs/common';
import {
  clearCompletedSchema, createTodoSchema, editTodoSchema, todoDateRangeSchema, todoSearchQuerySchema, updateTodoSchema, EDIT_TODO_KEYS,
  INVALID_CLEAR_COMPLETED_MESSAGE, INVALID_DESCRIPTION_MESSAGE, INVALID_PRIORITY_MESSAGE, INVALID_SEARCH_MESSAGE, INVALID_STATUS_MESSAGE, INVALID_TITLE_MESSAGE, SEARCH_LIMIT,
  type ClearCompletedResponse, type Todo, type TodoSearchResponse,
} from '@lista-tarefas/contracts';
import { Prisma } from '../generated/prisma/client.js';
import type { Todo as TodoRow } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export { INVALID_TITLE_MESSAGE, MAX_TITLE_LENGTH } from '@lista-tarefas/contracts';

/** Maior valor do `Int` (4 bytes) do PostgreSQL: ids acima dele nunca existem. */
const MAX_DATABASE_ID = 2147483647;

/** Janela, em ms, em que uma tarefa excluída ainda pode ser restaurada. */
export const RESTORE_WINDOW_MS = 60_000;

/** `plannedDate` é data de calendário: vai e volta como meia-noite UTC, sem fuso. */
const toDbDate = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

function toTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    done: row.done,
    createdAt: row.createdAt.toISOString(),
    plannedDate: row.plannedDate.toISOString().slice(0, 10),
    priority: row.priority,
    ...(row.description ? { description: row.description } : {}),
  };
}

/** `userId` vem sempre da sessão: toda leitura e escrita se limita às tarefas dessa conta. */
@Injectable()
export class TodosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: number, query: unknown = {}): Promise<Todo[]> {
    if (typeof query !== 'object' || query === null) throw new BadRequestException('intervalo de datas inválido');
    const { from, to } = query as { from?: unknown; to?: unknown };
    if (from === undefined && to === undefined) {
      return (await this.prisma.todo.findMany({ where: { userId, deletedAt: null }, orderBy: { id: 'asc' } })).map(toTodo);
    }
    const parsed = todoDateRangeSchema.safeParse({ from, to });
    if (!parsed.success) throw new BadRequestException('intervalo de datas inválido');
    const rows = await this.prisma.todo.findMany({
      where: { userId, deletedAt: null, plannedDate: { gte: toDbDate(parsed.data.from), lte: toDbDate(parsed.data.to) } },
      orderBy: { id: 'asc' },
    });
    return rows.map(toTodo);
  }

  async search(userId: number, query: unknown = {}): Promise<TodoSearchResponse> {
    const raw = (typeof query === 'object' && query !== null ? query : {}) as Record<string, unknown>;
    const parsed = todoSearchQuerySchema.safeParse(raw);
    if (!parsed.success) {
      const invalid = new Set(parsed.error.issues.map((issue) => issue.path[0]));
      if (invalid.has('q')) throw new BadRequestException(INVALID_SEARCH_MESSAGE);
      if (invalid.has('status')) throw new BadRequestException(INVALID_STATUS_MESSAGE);
      if (invalid.has('priority')) throw new BadRequestException(INVALID_PRIORITY_MESSAGE);
      throw new BadRequestException(INVALID_SEARCH_MESSAGE);
    }
    const { q, status, priority } = parsed.data;
    // O texto é literal: escapa o caractere de escape e os curingas do LIKE.
    const pattern = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    const conditions: Prisma.Sql[] = [
      Prisma.sql`"userId" = ${userId}`,
      Prisma.sql`"deletedAt" IS NULL`,
      Prisma.sql`(unaccent(lower("title")) LIKE unaccent(lower(${pattern})) OR unaccent(lower(coalesce("description", ''))) LIKE unaccent(lower(${pattern})))`,
    ];
    if (status) conditions.push(Prisma.sql`"done" = ${status === 'concluidas'}`);
    if (priority) conditions.push(Prisma.sql`"priority" = ${priority}::"Priority"`);
    const where = Prisma.join(conditions, ' AND ');
    // Mesmo instantâneo para a contagem e a página.
    const [count, rows] = await this.prisma.$transaction([
      this.prisma.$queryRaw<{ total: bigint }[]>`SELECT count(*) AS total FROM "Todo" WHERE ${where}`,
      this.prisma.$queryRaw<TodoRow[]>`SELECT * FROM "Todo" WHERE ${where} ORDER BY "plannedDate" DESC, "id" DESC LIMIT ${SEARCH_LIMIT}`,
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    return { items: rows.map(toTodo), total: Number(count[0]?.total ?? 0) };
  }

  async create(userId: number, input: unknown): Promise<Todo> {
    const parsed = createTodoSchema.safeParse(input);
    if (!parsed.success) {
      if (!createTodoSchema.pick({ title: true }).safeParse(input).success) {
        throw new BadRequestException(INVALID_TITLE_MESSAGE);
      }
      if (!createTodoSchema.pick({ description: true }).safeParse(input).success) {
        throw new BadRequestException(INVALID_DESCRIPTION_MESSAGE);
      }
      throw new BadRequestException('plannedDate ou priority inválida');
    }
    const row = await this.prisma.todo.create({
      data: {
        userId,
        title: parsed.data.title,
        // Do service, não do relógio do banco (a VM do Docker pode divergir).
        createdAt: new Date(),
        plannedDate: toDbDate(parsed.data.plannedDate),
        priority: parsed.data.priority ?? 'media',
        description: parsed.data.description ?? null,
      },
    });
    await this.purgeExpired();
    return toTodo(row);
  }

  async update(userId: number, id: string, input: unknown): Promise<Todo> {
    const numericId = Number(id);
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(numericId) || numericId <= 0) {
      throw new BadRequestException('id deve ser um inteiro positivo');
    }
    const parsed = updateTodoSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(this.updateErrorMessage(input));
    if (numericId > MAX_DATABASE_ID) throw new NotFoundException('Tarefa não encontrada');
    const { done, title, plannedDate, priority, description } = parsed.data as {
      done?: boolean; title?: string; plannedDate?: string; priority?: 'alta' | 'media' | 'baixa'; description?: string;
    };
    // Grava só o que veio: PATCH de campos diferentes não se sobrescrevem.
    const data: Prisma.TodoUpdateInput = {
      ...(done !== undefined ? { done } : {}),
      ...(title !== undefined ? { title } : {}),
      ...(plannedDate !== undefined ? { plannedDate: toDbDate(plannedDate) } : {}),
      ...(priority !== undefined ? { priority } : {}),
      ...(description !== undefined ? { description: description === '' ? null : description } : {}),
    };
    const { count } = await this.prisma.todo.updateMany({ where: { id: numericId, userId, deletedAt: null }, data });
    if (count === 0) throw new NotFoundException('Tarefa não encontrada');
    const row = await this.prisma.todo.findFirst({ where: { id: numericId, userId, deletedAt: null } });
    if (!row) throw new NotFoundException('Tarefa não encontrada');
    return toTodo(row);
  }

  async remove(userId: number, id: string): Promise<void> {
    const numericId = Number(id);
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(numericId) || numericId <= 0) {
      throw new BadRequestException('id deve ser um inteiro positivo');
    }
    if (numericId > MAX_DATABASE_ID) throw new NotFoundException('Tarefa não encontrada');
    const { count } = await this.prisma.todo.updateMany({
      where: { id: numericId, userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) throw new NotFoundException('Tarefa não encontrada');
    await this.purgeExpired();
  }

  async clearCompleted(userId: number, input: unknown): Promise<ClearCompletedResponse> {
    const parsed = clearCompletedSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(INVALID_CLEAR_COMPLETED_MESSAGE);
    const ids = [...new Set(parsed.data.ids)];
    const rows = await this.prisma.todo.updateManyAndReturn({
      where: { id: { in: ids }, userId, done: true, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    const removed = rows.sort((a, b) => a.id - b.id);
    await this.purgeExpired();
    return { removed: removed.map(toTodo) };
  }

  async restore(userId: number, id: string): Promise<Todo> {
    const numericId = Number(id);
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(numericId) || numericId <= 0) {
      throw new BadRequestException('id deve ser um inteiro positivo');
    }
    if (numericId > MAX_DATABASE_ID) throw new NotFoundException('Tarefa não encontrada');
    const limit = new Date(Date.now() - RESTORE_WINDOW_MS);
    const { count } = await this.prisma.todo.updateMany({
      where: { id: numericId, userId, deletedAt: { not: null, gte: limit } },
      data: { deletedAt: null },
    });
    if (count === 0) {
      const row = await this.prisma.todo.findUnique({ where: { id: numericId, userId } });
      await this.purgeExpired();
      if (!row) throw new NotFoundException('Tarefa não encontrada');
      if (row.deletedAt === null) throw new ConflictException('A tarefa não está excluída.');
      if (row.deletedAt < limit) throw new GoneException('O prazo para desfazer a exclusão acabou.');
      // Corrida: outra chamada restaurou entre o update e a leitura.
      throw new ConflictException('A tarefa não está excluída.');
    }
    await this.purgeExpired();
    const restored = await this.prisma.todo.findUnique({ where: { id: numericId, userId } });
    if (!restored) throw new NotFoundException('Tarefa não encontrada');
    return toTodo(restored);
  }

  /** Apaga de vez as tarefas excluídas há mais que a janela (purga oportunista). */
  async purgeExpired(): Promise<void> {
    await this.prisma.todo.deleteMany({
      where: { deletedAt: { not: null, lt: new Date(Date.now() - RESTORE_WINDOW_MS) } },
    });
  }

  private updateErrorMessage(input: unknown): string {
    const doneMessage = 'done é obrigatório e deve ser booleano';
    if (typeof input !== 'object' || input === null || Array.isArray(input)) return doneMessage;
    const body = input as Record<string, unknown>;
    const keys = Object.keys(body);
    const editKeys = keys.filter((key) => (EDIT_TODO_KEYS as readonly string[]).includes(key));
    if (editKeys.length === 0) return doneMessage;
    if (editKeys.length !== keys.length) return 'corpo inválido';
    const fieldIsValid = (key: (typeof EDIT_TODO_KEYS)[number]) =>
      key in body ? editTodoSchema.safeParse({ [key]: body[key] }).success : true;
    if (!fieldIsValid('title')) return INVALID_TITLE_MESSAGE;
    if (!fieldIsValid('description')) return INVALID_DESCRIPTION_MESSAGE;
    return 'plannedDate ou priority inválida';
  }
}
