import type { Locator, Page } from '@playwright/test';

/** Abre o `Select` do shadcn/ui pelo gatilho e escolhe a opção pelo texto. */
export async function escolherNaLista(page: Page, gatilho: Locator, opcao: string) {
  await gatilho.click();
  await page.getByRole('option', { name: opcao, exact: true }).click();
}
