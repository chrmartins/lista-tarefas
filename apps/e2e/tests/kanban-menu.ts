import type { Locator, Page } from '@playwright/test';

/** Abre o menu "Kanban" da barra lateral (projetos e "+ Novo projeto"), se ele estiver fechado. */
export async function abrirKanban(page: Page, gatilho: Locator = page.getByRole('button', { name: 'Kanban', exact: true })) {
  if ((await gatilho.getAttribute('aria-expanded')) !== 'true') await gatilho.click();
  await page.getByRole('menu').waitFor();
}

/** Fecha o menu aberto. */
export async function fecharMenu(page: Page) {
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'hidden' });
}
