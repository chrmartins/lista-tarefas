import { BadRequestException, Injectable } from '@nestjs/common';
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
