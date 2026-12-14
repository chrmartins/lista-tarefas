import { expect, test, type Page } from '@playwright/test';

// Tema claro: o que só o navegador prova (prefers-color-scheme, localStorage, o primeiro quadro pintado e o contraste real).

const tema = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
const botaoTema = (page: Page) => page.getByRole('button', { name: /^Tema:/ });

async function escolher(page: Page, opcao: 'Claro' | 'Escuro' | 'Sistema') {
  await botaoTema(page).click();
  await page.getByRole('group', { name: 'Tema' }).getByRole('button', { name: opcao }).click();
}

test('"Sistema" é o padrão e acompanha o tema do sistema, também com a página aberta', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/tarefas');
  await expect(botaoTema(page)).toHaveAccessibleName('Tema: Sistema');
  expect(await tema(page)).toBe('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => tema(page)).toBe('dark');
});

test('a escolha vale na hora, fica salva e já está aplicada no primeiro quadro pintado ao recarregar', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/tarefas');
  await escolher(page, 'Claro');
  expect(await tema(page)).toBe('light');
  await expect(botaoTema(page)).toBeFocused();
  await expect(botaoTema(page)).toHaveAccessibleName('Tema: Claro');

  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      (window as unknown as { temaNoPrimeiroQuadro?: string }).temaNoPrimeiroQuadro = document.documentElement.dataset.theme;
    });
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => (window as unknown as { temaNoPrimeiroQuadro?: string }).temaNoPrimeiroQuadro)).toBe('light');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('light');

  await escolher(page, 'Escuro');
  expect(await tema(page)).toBe('dark');
  await page.reload();
  expect(await tema(page)).toBe('dark');
});

test('o menu de tema marca a opção escolhida e fecha com Esc devolvendo o foco', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/tarefas');
  await botaoTema(page).click();
  const grupo = page.getByRole('group', { name: 'Tema' });
  await expect(grupo.getByRole('button', { name: 'Sistema' })).toHaveAttribute('aria-pressed', 'true');
  await expect(grupo.getByRole('button', { name: 'Claro' })).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await expect(grupo).toBeHidden();
  await expect(botaoTema(page)).toBeFocused();
});

test('no claro, o quadro e o diálogo do cartão passam AA contra o fundo real', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.route('**/api/kanban', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      lanes: [
        { id: 1, name: 'A fazer', position: 0, cards: [{ id: 1, laneId: 1, title: 'Cartão claro', description: 'texto', position: 0 }] },
        { id: 2, name: 'Feito', position: 1, cards: [] },
      ],
    }),
  }));
  await page.goto('/kanban');
  await expect(page.getByRole('button', { name: /^Cartão claro/ })).toBeVisible();
  const razao = (seletor: string, propriedade: 'color' | 'borderTopColor' = 'color') => page.locator(seletor).first().evaluate((node, prop) => {
    const canais = (cor: string) => cor.match(/[\d.]+/g)!.map(Number);
    const luz = (cor: string) => canais(cor).slice(0, 3).map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }).reduce((soma, c, i) => soma + c * [0.2126, 0.7152, 0.0722][i], 0);
    const solido = (el: Element | null) => {
      let atual = el;
      while (atual) {
        const cor = getComputedStyle(atual).backgroundColor;
        if ((canais(cor)[3] ?? 1) > 0) return cor;
        atual = atual.parentElement;
      }
      return getComputedStyle(document.documentElement).backgroundColor;
    };
    const [alto, baixo] = [luz(getComputedStyle(node)[prop]), luz(solido(prop === 'color' ? node : node.parentElement))].sort((a, b) => b - a);
    return (alto + 0.05) / (baixo + 0.05);
  }, propriedade);

  expect(await tema(page)).toBe('light');
  for (const seletor of ['.kanban-lane-name', '.kanban-lane-count', '.kanban-lane-empty', '.kanban-card', '.app-nav-link[aria-current="page"]', '[data-status]']) {
    expect(await razao(seletor), seletor).toBeGreaterThanOrEqual(4.5);
  }
  expect(await razao('.kanban-card', 'borderTopColor'), 'borda do cartão').toBeGreaterThanOrEqual(3);

  await page.getByRole('button', { name: 'Novo cartão' }).click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  for (const seletor of ['.kanban-dialog-heading', '.kanban-dialog-prop-label', '.kanban-dialog-chip']) {
    expect(await razao(seletor), seletor).toBeGreaterThanOrEqual(4.5);
  }
  const placeholder = await dialogo.getByRole('textbox', { name: 'Título' }).evaluate((node) => {
    const luz = (cor: string) => cor.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }).reduce((soma, c, i) => soma + c * [0.2126, 0.7152, 0.0722][i], 0);
    const fundo = getComputedStyle(node.closest('dialog')!).backgroundColor;
    const [alto, baixo] = [luz(getComputedStyle(node, '::placeholder').color), luz(fundo)].sort((a, b) => b - a);
    return (alto + 0.05) / (baixo + 0.05);
  });
  expect(placeholder, 'placeholder do título').toBeGreaterThanOrEqual(4.5);
});
