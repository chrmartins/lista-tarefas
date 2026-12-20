import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { KanbanBoard, KanbanCardSummary, KanbanProject } from '@lista-tarefas/contracts';
import type { SessaoAtiva } from '../auth/auth.service.js';
import { SessaoAtual } from '../auth/sessao.guard.js';
import { KanbanService, type LaneSummary } from './kanban.service.js';
import { ProjetosService } from './projetos.service.js';

@Controller('kanban')
export class KanbanController {
  constructor(private readonly kanban: KanbanService, private readonly projetos: ProjetosService) {}

  @Get('boards')
  listProjects(@SessaoAtual() sessao: SessaoAtiva): Promise<KanbanProject[]> {
    return this.projetos.listProjects(sessao.conta.id);
  }

  @Post('boards')
  createProject(@SessaoAtual() sessao: SessaoAtiva, @Body() body: unknown): Promise<KanbanProject> {
    return this.projetos.createProject(sessao.conta.id, body);
  }

  @Get('boards/:id')
  getBoardOf(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string): Promise<KanbanBoard> {
    return this.kanban.getBoardOf(sessao.conta.id, id);
  }

  @Patch('boards/:id')
  renameProject(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Body() body: unknown): Promise<KanbanProject> {
    return this.projetos.renameProject(sessao.conta.id, id, body);
  }

  @Delete('boards/:id')
  @HttpCode(204)
  deleteProject(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string): Promise<void> {
    return this.projetos.deleteProject(sessao.conta.id, id);
  }

  @Post('boards/:boardId/lanes')
  createLaneIn(@SessaoAtual() sessao: SessaoAtiva, @Param('boardId') boardId: string, @Body() body: unknown): Promise<LaneSummary> {
    return this.kanban.createLaneIn(sessao.conta.id, boardId, body);
  }

  @Patch('lanes/:id')
  renameLane(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Body() body: unknown): Promise<LaneSummary> {
    return this.kanban.renameLane(sessao.conta.id, id, body);
  }

  @Post('lanes/:id/move')
  @HttpCode(200)
  moveLane(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Body() body: unknown): Promise<KanbanBoard> {
    return this.kanban.moveLane(sessao.conta.id, id, body);
  }

  @Delete('lanes/:id')
  @HttpCode(204)
  deleteLane(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Query() query: unknown): Promise<void> {
    return this.kanban.deleteLane(sessao.conta.id, id, query);
  }

  @Post('lanes/:laneId/cards')
  createCard(@SessaoAtual() sessao: SessaoAtiva, @Param('laneId') laneId: string, @Body() body: unknown): Promise<KanbanCardSummary> {
    return this.kanban.createCard(sessao.conta.id, laneId, body);
  }

  @Patch('cards/:id')
  updateCard(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Body() body: unknown): Promise<KanbanCardSummary> {
    return this.kanban.updateCard(sessao.conta.id, id, body);
  }

  @Delete('cards/:id')
  @HttpCode(204)
  deleteCard(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string): Promise<void> {
    return this.kanban.deleteCard(sessao.conta.id, id);
  }

  @Post('cards/:id/move')
  @HttpCode(200)
  moveCard(@SessaoAtual() sessao: SessaoAtiva, @Param('id') id: string, @Body() body: unknown): Promise<KanbanCardSummary> {
    return this.kanban.moveCard(sessao.conta.id, id, body);
  }
}
