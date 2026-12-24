import { Module } from '@nestjs/common';
import { AssinaturaModule } from './assinatura/assinatura.module.js';
import { AuthModule } from './auth/auth.module.js';
import { EmailModule } from './email/email.module.js';
import { HealthController } from './health/health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { KanbanModule } from './kanban/kanban.module.js';
import { NotesModule } from './notes/notes.module.js';
import { TodosModule } from './todos/todos.module.js';

@Module({
  imports: [PrismaModule, AuthModule, EmailModule, AssinaturaModule, TodosModule, KanbanModule, NotesModule],
  controllers: [HealthController],
})
export class AppModule {}
