import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller.js';
import { TodosModule } from './todos/todos.module.js';

@Module({
  imports: [TodosModule],
  controllers: [HealthController],
})
export class AppModule {}
