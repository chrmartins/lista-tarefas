import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createTodoSchema, updateTodoSchema, INVALID_TITLE_MESSAGE, type Todo } from '@lista-tarefas/contracts';

export { INVALID_TITLE_MESSAGE, MAX_TITLE_LENGTH } from '@lista-tarefas/contracts';

@Injectable()
export class TodosService {
  private readonly todos: Todo[] = [];
  private nextId = 1;

  findAll(): Todo[] {
    return [...this.todos];
  }

  create(input: unknown): Todo {
    const parsed = createTodoSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(INVALID_TITLE_MESSAGE);
    const todo: Todo = {
      id: this.nextId++,
      title: parsed.data.title,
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
    const parsed = updateTodoSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException('done é obrigatório e deve ser booleano');
    }
    const index = this.todos.findIndex((todo) => todo.id === numericId);
    if (index === -1) throw new NotFoundException('Tarefa não encontrada');
    const updated = { ...this.todos[index], done: parsed.data.done };
    this.todos[index] = updated;
    return updated;
  }
}
