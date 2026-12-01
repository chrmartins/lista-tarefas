import type { INestApplication } from '@nestjs/common';

export const GLOBAL_PREFIX = 'api';

/** Configuração compartilhada entre `main.ts` e os testes e2e. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(GLOBAL_PREFIX);
}
