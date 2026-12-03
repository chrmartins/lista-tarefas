import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  createTodoSchema, editTodoSchema, todoDateRangeSchema, updateTodoSchema, EDIT_TODO_KEYS,
  INVALID_DESCRIPTION_MESSAGE, INVALID_TITLE_MESSAGE, type Todo,
} from '@lista-tarefas/contracts';

export { INVALID_TITLE_MESSAGE, MAX_TITLE_LENGTH } from '@lista-tarefas/contracts';

@Injectable()
export class TodosService {
  private readonly todos: Todo[] = [];
  private nextId = 1;

  findAll(query: unknown = {}): Todo[] {
    if (typeof query !== 'object' || query === null) throw new BadRequestException('intervalo de datas inválido');
    const { from, to } = query as { from?: unknown; to?: unknown };
    if (from === undefined && to === undefined) return [...this.todos];
    const parsed = todoDateRangeSchema.safeParse({ from, to });
    if (!parsed.success) throw new BadRequestException('intervalo de datas inválido');
    return this.todos.filter((todo) => todo.plannedDate >= parsed.data.from && todo.plannedDate <= parsed.data.to);
  }

  create(input: unknown): Todo {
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
    const createdAt = new Date().toISOString();
    const todo: Todo = {
      id: this.nextId++,
      title: parsed.data.title,
      done: false,
      createdAt,
      plannedDate: parsed.data.plannedDate,
      priority: parsed.data.priority ?? 'media',
      ...(parsed.data.description ? { description: parsed.data.description } : {}),
    };
    this.todos.push(todo);
    return todo;
  }

  update(id: string, input: unknown): Todo {
    const numericId = Number(id);
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(numericId) || numericId <= 0) {
      throw new BadRequestException('id deve ser um inteiro positivo');
    }
    const parsed = updateTodoSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(this.updateErrorMessage(input));
    const index = this.todos.findIndex((todo) => todo.id === numericId);
    if (index === -1) throw new NotFoundException('Tarefa não encontrada');
    const { description, ...rest } = { ...this.todos[index], ...parsed.data } as Todo;
    // Monta a tarefa inteira antes de substituir: nada de mutação parcial.
    const updated: Todo = description ? { ...rest, description } : rest;
    this.todos[index] = updated;
    return updated;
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
