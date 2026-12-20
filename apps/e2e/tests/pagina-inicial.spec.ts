import { expect } from '@playwright/test';
import { test } from './conta.js';

// Não depende da implementação das tarefas: roda no CI desde já e prova que a
// infraestrutura (api + web + Playwright) está de pé.
test('a página inicial carrega e enxerga a api pelo rewrite', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Fluxo' })).toBeVisible();
  await expect(page.getByText('API: ok')).toBeVisible();
});
