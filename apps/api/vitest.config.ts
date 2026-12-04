import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './scripts/test-db.mjs';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
    globalSetup: ['./test/support/global-setup.ts'],
    // Os arquivos compartilham o banco de teste: um de cada vez.
    fileParallelism: false,
    // Nunca o banco de desenvolvimento: sempre lista_tarefas_test.
    env: { DATABASE_URL: testDatabaseUrl('test') },
  },
});
