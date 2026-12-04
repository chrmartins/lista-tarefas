import type { Page } from '@playwright/test';

/**
 * Filtros (status e importância) e mês/ano ficam em menus da barra. Abre o menu se estiver
 * fechado: um clique fora (numa tarefa, por exemplo) fecha o menu.
 */
export async function abrirMenu(page: Page, nome: 'Filtros' | 'Mês e ano') {
  const botao = page.getByRole('button', { name: new RegExp(`^${nome}`) });
  if ((await botao.getAttribute('aria-expanded')) !== 'true') await botao.click();
}
