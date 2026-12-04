import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { Todo, TodoSearchResponse } from '@lista-tarefas/contracts';
import { TodosService } from './todos.service.js';

@Controller('todos')
export class TodosController {
  constructor(private readonly todos: TodosService) {}

  @Get()
  findAll(@Query() query: unknown): Promise<Todo[]> {
    return this.todos.findAll(query);
  }

  // Antes de qualquer rota com :id, para "search" não ser tomado por id.
  @Get('search')
  search(@Query() query: unknown): Promise<TodoSearchResponse> {
    return this.todos.search(query);
  }

  @Post()
  create(@Body() body: unknown): Promise<Todo> {
    return this.todos.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown): Promise<Todo> {
    return this.todos.update(id, body);
  }

  @Post(':id/restore')
  @HttpCode(200)
  restore(@Param('id') id: string): Promise<Todo> {
    return this.todos.restore(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.todos.remove(id);
  }
}
