import { expect, test } from '@playwright/test';

// Não depende da implementação das tarefas: roda no CI desde já e prova que a
// infraestrutura (api + web + Playwright) está de pé.
test('a página inicial carrega e enxerga a api pelo rewrite', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Lista de tarefas' })).toBeVisible();
  await expect(page.getByText('API: ok')).toBeVisible();
});
