import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  createTodoSchema, editTodoSchema, todoDateRangeSchema, updateTodoSchema, EDIT_TODO_KEYS,
  INVALID_DESCRIPTION_MESSAGE, INVALID_TITLE_MESSAGE, type Todo,
} from '@lista-tarefas/contracts';
import { Prisma } from '../generated/prisma/client.js';
import type { Todo as TodoRow } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export { INVALID_TITLE_MESSAGE, MAX_TITLE_LENGTH } from '@lista-tarefas/contracts';

/** Maior valor do `Int` (4 bytes) do PostgreSQL: ids acima dele nunca existem. */
const MAX_DATABASE_ID = 2147483647;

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

@Injectable()
export class TodosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: unknown = {}): Promise<Todo[]> {
    if (typeof query !== 'object' || query === null) throw new BadRequestException('intervalo de datas inválido');
    const { from, to } = query as { from?: unknown; to?: unknown };
    if (from === undefined && to === undefined) {
      return (await this.prisma.todo.findMany({ orderBy: { id: 'asc' } })).map(toTodo);
    }
    const parsed = todoDateRangeSchema.safeParse({ from, to });
    if (!parsed.success) throw new BadRequestException('intervalo de datas inválido');
    const rows = await this.prisma.todo.findMany({
      where: { plannedDate: { gte: toDbDate(parsed.data.from), lte: toDbDate(parsed.data.to) } },
      orderBy: { id: 'asc' },
    });
    return rows.map(toTodo);
  }

  async create(input: unknown): Promise<Todo> {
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
        title: parsed.data.title,
        // Do service, não do relógio do banco (a VM do Docker pode divergir).
        createdAt: new Date(),
        plannedDate: toDbDate(parsed.data.plannedDate),
        priority: parsed.data.priority ?? 'media',
        description: parsed.data.description ?? null,
      },
    });
    return toTodo(row);
  }

  async update(id: string, input: unknown): Promise<Todo> {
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
    try {
      return toTodo(await this.prisma.todo.update({ where: { id: numericId }, data }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Tarefa não encontrada');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const numericId = Number(id);
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(numericId) || numericId <= 0) {
      throw new BadRequestException('id deve ser um inteiro positivo');
    }
    if (numericId > MAX_DATABASE_ID) throw new NotFoundException('Tarefa não encontrada');
    try {
      await this.prisma.todo.delete({ where: { id: numericId } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Tarefa não encontrada');
      }
      throw error;
    }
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
