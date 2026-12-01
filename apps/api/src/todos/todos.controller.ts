import { Body, Controller, Get, Post } from '@nestjs/common';
import type { Todo } from '@lista-tarefas/contracts';
import { TodosService } from './todos.service.js';

@Controller('todos')
export class TodosController {
  constructor(private readonly todos: TodosService) {}

  @Get()
  findAll(): Todo[] {
    return this.todos.findAll();
  }

  @Post()
  create(@Body() body: unknown): Todo {
    return this.todos.create(body);
  }
}
