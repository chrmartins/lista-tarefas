import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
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

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown): Todo {
    return this.todos.update(id, body);
  }
}
