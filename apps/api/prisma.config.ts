import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Em desenvolvimento, lê o .env da raiz se existir. A conexão vem sempre do
// ambiente, nunca do código; `prisma generate` não precisa dela.
const envFile = new URL('../../.env', import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
