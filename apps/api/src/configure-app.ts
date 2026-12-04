import type { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DatabaseUnavailableFilter } from './prisma/database-unavailable.filter.js';

export const GLOBAL_PREFIX = 'api';

/** Configuração compartilhada entre `main.ts` e os testes e2e. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(GLOBAL_PREFIX);
  app.useGlobalFilters(new DatabaseUnavailableFilter(app.get(HttpAdapterHost).httpAdapter));
}
