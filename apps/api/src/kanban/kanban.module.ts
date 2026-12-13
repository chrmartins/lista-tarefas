import { Module } from '@nestjs/common';
import { KanbanController } from './kanban.controller.js';
import { KanbanService } from './kanban.service.js';

@Module({
  controllers: [KanbanController],
  providers: [KanbanService],
})
export class KanbanModule {}
