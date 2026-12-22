import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { ClearCompletedResponse, Todo, TodoSearchResponse } from '@lista-tarefas/contracts';
import type { SessaoAtiva } from '../auth/auth.service.js';
import { SessaoAtual } from '../auth/sessao.guard.js';
import { TodosService } from './todos.service.js';

@Controller('todos')
export class TodosController {
  constructor(private readonly todos: TodosService) {}

  @Get()
  findAll(@SessaoAtual() sessao: SessaoAtiva, @Query() query: unknown): Promise<Todo[]> {
    return this.todos.findAll(sessao.conta.id, query);
  }

  // Antes de qualquer rota com :id, para "search" não ser tomado por id.
  @Get('search')
  search(@SessaoAtual() sessao: SessaoAtiva, @Query() query: unknown): Promise<TodoSearchResponse> {
    return this.todos.search(sessao.conta.id, query);
  }

  @Post()
  create(@SessaoAtual() sessao: SessaoAtiva, @Body() body: unknown): Promise<Todo> {
    return this.todos.create(sessao.conta.id, body);
  }

  // Antes das rotas com :id.
  @Post('clear-completed')
  @HttpCode(200)
  clearCompleted(@SessaoAtual() sessao: SessaoAtiva, @Body() body: unknown): Promise<ClearCompletedResponse> {
    return this.todos.clearCompleted(sessao.conta.id, body);
  }

  @Patch(':id')
  update(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Body() body: unknown): Promise<Todo> {
    return this.todos.update(sessao.conta.id, id, body);
  }

  @Post(':id/restore')
  @HttpCode(200)
  restore(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string): Promise<Todo> {
    return this.todos.restore(sessao.conta.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string): Promise<void> {
    return this.todos.remove(sessao.conta.id, id);
  }
}
