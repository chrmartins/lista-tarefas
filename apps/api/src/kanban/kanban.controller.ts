import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { KanbanBoard, KanbanCardSummary } from '@lista-tarefas/contracts';
import { KanbanService, type LaneSummary } from './kanban.service.js';

@Controller('kanban')
export class KanbanController {
  constructor(private readonly kanban: KanbanService) {}

  @Get()
  getBoard(): Promise<KanbanBoard> {
    return this.kanban.getBoard();
  }

  @Post('lanes')
  createLane(@Body() body: unknown): Promise<LaneSummary> {
    return this.kanban.createLane(body);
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
