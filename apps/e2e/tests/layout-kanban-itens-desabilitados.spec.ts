import { expect, type Locator, type Page } from '@playwright/test';
import { test } from './conta.js';

// O que só o navegador prova (CA-11 da spec 07): item desabilitado dos menus ⋯ do quadro parece desabilitado,
// sem prender cor exata: cor diferente da do item ativo, cursor not-allowed e contraste >= 3:1 sobre o painel.

const carta = (id: number, laneId: number, title: string) => ({ id, laneId, title, createdAt: '2026-01-01T00:00:00.000Z' });

async function quadro(page: Page, lanes: Array<{ id: number; name: string; cards: ReturnType<typeof carta>[] }>) {
  await page.route((url) => url.pathname === '/api/kanban/boards/1', (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ lanes }) });
  });
  await page.goto('/kanban/1');
}

async function medir(item: Locator) {
  return item.evaluate((el) => {
    const canais = (cor: string) => cor.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const luminancia = (cor: string) => {
      const [r, g, b] = canais(cor).map((c) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const razao = (a: string, b: string) => {
      const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
      return (x + 0.05) / (y + 0.05);
    };
    let fundo: Element | null = el;
    let cor = '';
    while (fundo) {
      cor = getComputedStyle(fundo).backgroundColor;
      if (!cor.startsWith('rgba') || Number(cor.split(',')[3]?.replace(')', '')) > 0) break;
      fundo = fundo.parentElement;
    }
    const estilo = getComputedStyle(el);
    return { cor: estilo.color, cursor: estilo.cursor, contraste: razao(estilo.color, cor) };
  });
}

async function conferir(ativo: Locator, desabilitado: Locator) {
  await expect(desabilitado).toBeDisabled();
  const a = await medir(ativo);
  const d = await medir(desabilitado);
  expect(d.cor).not.toBe(a.cor);
  expect(d.cursor).toBe('not-allowed');
  expect(d.contraste).toBeGreaterThanOrEqual(3);
}

test.describe('itens desabilitados dos menus do quadro', () => {
  test('CA-11: no menu do cartão, Subir (primeiro) e Descer (último) parecem desabilitados', async ({ page }) => {
    await quadro(page, [
      { id: 1, name: 'Lista', cards: [carta(1, 1, 'Primeiro'), carta(2, 1, 'Meio'), carta(3, 1, 'Último')] },
    ]);
    const cartao = (titulo: string) => page.getByRole('listitem').filter({ hasText: titulo }).getByRole('button', { name: 'Ações do cartão' });
    await cartao('Primeiro').click();
    await conferir(page.getByRole('menuitem', { name: 'Descer' }), page.getByRole('menuitem', { name: 'Subir' }));
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await cartao('Último').click();
    await conferir(page.getByRole('menuitem', { name: 'Subir' }), page.getByRole('menuitem', { name: 'Descer' }));
  });

  test('CA-11: no menu da raia, Mover para a esquerda e para a direita nas pontas parecem desabilitados', async ({ page }) => {
    await quadro(page, [
      { id: 1, name: 'Esquerda', cards: [] },
      { id: 2, name: 'Direita', cards: [] },
    ]);
    const raia = (nome: string) => page.getByRole('region', { name: nome }).getByRole('button', { name: 'Ações da raia' });
    await raia('Esquerda').click();
    await conferir(page.getByRole('menuitem', { name: 'Mover para a direita' }), page.getByRole('menuitem', { name: 'Mover para a esquerda' }));
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await raia('Direita').click();
    await conferir(page.getByRole('menuitem', { name: 'Mover para a esquerda' }), page.getByRole('menuitem', { name: 'Mover para a direita' }));
  });

  test('CA-11: na única raia, Apagar raia parece desabilitado', async ({ page }) => {
    await quadro(page, [{ id: 1, name: 'Sozinha', cards: [] }]);
    await page.getByRole('region', { name: 'Sozinha' }).getByRole('button', { name: 'Ações da raia' }).click();
    await conferir(page.getByRole('menuitem', { name: 'Renomear' }), page.getByRole('menuitem', { name: 'Apagar raia' }));
  });
});
