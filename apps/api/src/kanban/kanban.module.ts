import { Module } from '@nestjs/common';
import { KanbanController } from './kanban.controller.js';
import { ProjetosService } from './projetos.service.js';
import { KanbanService } from './kanban.service.js';

@Module({
  controllers: [KanbanController],
  providers: [KanbanService, ProjetosService],
})
export class KanbanModule {}
