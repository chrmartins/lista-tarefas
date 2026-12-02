import { defineConfig } from '@playwright/test';

const WEB_PORT = Number(process.env.WEB_PORT ?? 3000);
const API_PORT = Number(process.env.API_PORT ?? 3001);

export default defineConfig({
  testDir: './tests',
  // Os dados da api ficam em memória e não há rota de reset: os testes rodam
  // num único worker, na ordem em que são declarados, e o caso "lista vazia" é
  // o primeiro a rodar.
  // Retry desligado de propósito: uma segunda tentativa já não encontraria a
  // api recém-iniciada.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  // Sobe a api e o web já compilados (o turbo roda os builds antes desta task).
  // Sem reuseExistingServer: o teste de "lista vazia" exige uma api recém-iniciada.
  webServer: [
    {
      command: 'node ../api/dist/main.js',
      cwd: import.meta.dirname,
      url: `http://localhost:${API_PORT}/api/health`,
      env: { API_PORT: String(API_PORT) },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `pnpm --filter @lista-tarefas/web exec next start --port ${WEB_PORT}`,
      cwd: import.meta.dirname,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_PORT: String(API_PORT) },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
