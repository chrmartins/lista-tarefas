import type { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { DatabaseUnavailableFilter } from './prisma/database-unavailable.filter.js';

export const GLOBAL_PREFIX = 'api';

/** Configuração compartilhada entre `main.ts` e os testes e2e. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(GLOBAL_PREFIX);
  // Antes do parser de corpo, para valer também nas respostas de erro dele.
  app.use(helmet());
  app.use(`/${GLOBAL_PREFIX}/auth`, (_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.useGlobalFilters(new DatabaseUnavailableFilter(app.get(HttpAdapterHost).httpAdapter));
}
