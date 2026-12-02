import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Todo } from '@lista-tarefas/contracts';

export const MAX_TITLE_LENGTH = 200;
export const INVALID_TITLE_MESSAGE = 'title é obrigatório e deve ter de 1 a 200 caracteres';

@Injectable()
export class TodosService {
  private readonly todos: Todo[] = [];
  private nextId = 1;

  findAll(): Todo[] {
    return [...this.todos];
  }

  create(input: unknown): Todo {
    const title = this.parseTitle(input);
    const todo: Todo = {
      id: this.nextId++,
      title,
      done: false,
      createdAt: new Date().toISOString(),
    };
    this.todos.push(todo);
    return todo;
  }

  update(id: string, input: unknown): Todo {
    const numericId = Number(id);
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(numericId) || numericId <= 0) {
      throw new BadRequestException('id deve ser um inteiro positivo');
    }
    const done = typeof input === 'object' && input !== null ? (input as { done?: unknown }).done : undefined;
    if (typeof done !== 'boolean') {
      throw new BadRequestException('done é obrigatório e deve ser booleano');
    }
    const index = this.todos.findIndex((todo) => todo.id === numericId);
    if (index === -1) throw new NotFoundException('Tarefa não encontrada');
    const updated = { ...this.todos[index], done };
    this.todos[index] = updated;
    return updated;
  }

  /** Aplica o trim e valida (1 a 200 caracteres) antes de qualquer efeito, para um erro não consumir o id. */
  private parseTitle(input: unknown): string {
    const title = typeof input === 'object' && input !== null ? (input as { title?: unknown }).title : undefined;
    if (typeof title !== 'string') throw new BadRequestException(INVALID_TITLE_MESSAGE);
    const trimmed = title.trim();
    if (trimmed.length < 1 || trimmed.length > MAX_TITLE_LENGTH) {
      throw new BadRequestException(INVALID_TITLE_MESSAGE);
    }
    return trimmed;
  }
}
