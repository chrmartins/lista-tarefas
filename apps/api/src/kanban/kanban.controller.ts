import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { KanbanBoard, KanbanCardSummary, KanbanProject } from '@lista-tarefas/contracts';
import { KanbanService, type LaneSummary } from './kanban.service.js';
import { ProjetosService } from './projetos.service.js';

@Controller('kanban')
export class KanbanController {
  constructor(private readonly kanban: KanbanService, private readonly projetos: ProjetosService) {}

  @Get('boards')
  listProjects(): Promise<KanbanProject[]> {
    return this.projetos.listProjects();
  }

  @Post('boards')
  createProject(@Body() body: unknown): Promise<KanbanProject> {
    return this.projetos.createProject(body);
  }

  @Get('boards/:id')
  getBoardOf(@Param('id') id: string): Promise<KanbanBoard> {
    return this.kanban.getBoardOf(id);
  }

  @Patch('boards/:id')
  renameProject(@Param('id') id: string, @Body() body: unknown): Promise<KanbanProject> {
    return this.projetos.renameProject(id, body);
  }

  @Delete('boards/:id')
  @HttpCode(204)
  deleteProject(@Param('id') id: string): Promise<void> {
    return this.projetos.deleteProject(id);
  }

  @Post('boards/:boardId/lanes')
  createLaneIn(@Param('boardId') boardId: string, @Body() body: unknown): Promise<LaneSummary> {
    return this.kanban.createLaneIn(boardId, body);
  }

  @Patch('lanes/:id')
  renameLane(@Param('id') id: string, @Body() body: unknown): Promise<LaneSummary> {
    return this.kanban.renameLane(id, body);
  }

  @Post('lanes/:id/move')
  @HttpCode(200)
  moveLane(@Param('id') id: string, @Body() body: unknown): Promise<KanbanBoard> {
    return this.kanban.moveLane(id, body);
  }

  @Delete('lanes/:id')
  @HttpCode(204)
  deleteLane(@Param('id') id: string, @Query() query: unknown): Promise<void> {
    return this.kanban.deleteLane(id, query);
  }

  @Post('lanes/:laneId/cards')
  createCard(@Param('laneId') laneId: string, @Body() body: unknown): Promise<KanbanCardSummary> {
    return this.kanban.createCard(laneId, body);
  }

  @Patch('cards/:id')
  updateCard(@Param('id') id: string, @Body() body: unknown): Promise<KanbanCardSummary> {
    return this.kanban.updateCard(id, body);
  }

  @Delete('cards/:id')
  @HttpCode(204)
  deleteCard(@Param('id') id: string): Promise<void> {
    return this.kanban.deleteCard(id);
  }

  @Post('cards/:id/move')
  @HttpCode(200)
  moveCard(@Param('id') id: string, @Body() body: unknown): Promise<KanbanCardSummary> {
    return this.kanban.moveCard(id, body);
  }
}
