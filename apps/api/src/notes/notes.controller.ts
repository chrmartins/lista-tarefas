import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import type { Note } from '@lista-tarefas/contracts';
import type { SessaoAtiva } from '../auth/auth.service.js';
import { SessaoAtual } from '../auth/sessao.guard.js';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get()
  findAll(@SessaoAtual() sessao: SessaoAtiva): Promise<Note[]> {
    return this.notes.findAll(sessao.conta.id);
  }

  @Post()
  create(@SessaoAtual() sessao: SessaoAtiva, @Body() body: unknown): Promise<Note> {
    return this.notes.create(sessao.conta.id, body);
  }

  @Patch(':id')
  update(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Body() body: unknown): Promise<Note> {
    return this.notes.update(sessao.conta.id, id, body);
  }

  @Post(':id/move')
  @HttpCode(200)
  move(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Body() body: unknown): Promise<Note[]> {
    return this.notes.move(sessao.conta.id, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string): Promise<void> {
    return this.notes.remove(sessao.conta.id, id);
  }

  @Post(':id/restore')
  @HttpCode(200)
  restore(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string): Promise<Note> {
    return this.notes.restore(sessao.conta.id, id);
  }
}
