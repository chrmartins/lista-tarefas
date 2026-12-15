import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import type { Note } from '@lista-tarefas/contracts';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get()
  findAll(): Promise<Note[]> {
    return this.notes.findAll();
  }

  @Post()
  create(@Body() body: unknown): Promise<Note> {
    return this.notes.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown): Promise<Note> {
    return this.notes.update(id, body);
  }

  @Post(':id/move')
  @HttpCode(200)
  move(@Param('id') id: string, @Body() body: unknown): Promise<Note[]> {
    return this.notes.move(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.notes.remove(id);
  }

  @Post(':id/restore')
  @HttpCode(200)
  restore(@Param('id') id: string): Promise<Note> {
    return this.notes.restore(id);
  }
}
