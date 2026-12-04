import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import type { Todo } from '@lista-tarefas/contracts';
import { TodosService } from './todos.service.js';

@Controller('todos')
export class TodosController {
  constructor(private readonly todos: TodosService) {}

  @Get()
  findAll(@Query() query: unknown): Promise<Todo[]> {
    return this.todos.findAll(query);
  }

  @Post()
  create(@Body() body: unknown): Promise<Todo> {
    return this.todos.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown): Promise<Todo> {
    return this.todos.update(id, body);
  }
}
