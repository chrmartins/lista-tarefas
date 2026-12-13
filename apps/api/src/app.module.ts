import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { KanbanModule } from './kanban/kanban.module.js';
import { TodosModule } from './todos/todos.module.js';

@Module({
  imports: [PrismaModule, TodosModule, KanbanModule],
  controllers: [HealthController],
})
export class AppModule {}
