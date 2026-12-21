import { defineConfig } from '@playwright/test';
import { testDatabaseUrl } from '../api/scripts/test-db.mjs';

const WEB_PORT = Number(process.env.WEB_PORT ?? 3000);
const API_PORT = Number(process.env.API_PORT ?? 3001);

// Câmera lenta (SLOWMO, em ms por ação) para assistir aos testes: pnpm test:qa.
// Com ela, cada teste ganha até 10 min; sem ela, fica nos 30 s padrão.
const SLOWMO = Number(process.env.SLOWMO ?? 0);

export default defineConfig({
  timeout: SLOWMO > 0 ? 10 * 60_000 : 30_000,
  testDir: './tests',
  // A api grava no banco lista_tarefas_e2e (esvaziado por `db:test:prepare e2e`
  // antes da execução) e não há rota de reset: um worker só, e nenhum teste
  // depende da api vazia durante a execução (títulos únicos ou respostas simuladas).
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    locale: 'pt-BR',
    // O app segue o tema do sistema por padrão; os testes rodam no escuro, como antes do tema claro.
    // O claro tem as provas dele em tema-claro.spec.ts (e no CA-11 de acessibilidade, que roda nos dois).
    colorScheme: 'dark',
    trace: 'retain-on-failure',
    launchOptions: { slowMo: SLOWMO },
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  // Sobe a api e o web já compilados (o turbo roda os builds antes desta task).
  // Sem reuseExistingServer: cada execução sobe api e web próprios, nas portas dadas.
  webServer: [
    {
      command: 'node ../api/test/servidor-e2e.mjs',
      cwd: import.meta.dirname,
      url: `http://localhost:${API_PORT}/api/health`,
      env: {
        API_PORT: String(API_PORT),
        DATABASE_URL: testDatabaseUrl('e2e'),
        // Valores de mentira: o servidor de teste troca o gateway da Stripe por um falso, sem rede.
        STRIPE_SECRET_KEY: 'sk_test_falsa',
        STRIPE_WEBHOOK_SECRET: 'whsec_falso',
        STRIPE_PRICE_ID: 'price_falso',
        APP_URL: `http://localhost:${WEB_PORT}`,
      },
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
