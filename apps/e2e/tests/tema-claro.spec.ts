import { abrirKanban, fecharMenu } from './kanban-menu.js';
import { expect, type Page } from '@playwright/test';
import { test } from './conta.js';
import { criarProjeto, quadroUrl } from './projetos.js';

// Tema claro: o que só o navegador prova (prefers-color-scheme, localStorage, o primeiro quadro pintado e o contraste real).

const tema = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
const botaoTema = (page: Page) => page.getByRole('button', { name: /^Tema:/ });

async function escolher(page: Page, opcao: 'Claro' | 'Escuro' | 'Sistema') {
  await botaoTema(page).click();
  await page.getByRole('menuitemradio', { name: opcao }).click();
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
  const grupo = page.getByRole('menu');
  await expect(grupo.getByRole('menuitemradio', { name: 'Sistema' })).toHaveAttribute('aria-checked', 'true');
  await expect(grupo.getByRole('menuitemradio', { name: 'Claro' })).toHaveAttribute('aria-checked', 'false');
  await page.keyboard.press('Escape');
  await expect(grupo).toBeHidden();
  await expect(botaoTema(page)).toBeFocused();
});

test('no claro, o quadro e o diálogo do cartão passam AA contra o fundo real', async ({ page, request }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  const projeto = await criarProjeto(request, 'Claro');
  await criarProjeto(request, 'Claro outro');
  await page.route(`**/api/kanban/boards/${projeto.id}`, (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      lanes: [
        { id: 1, name: 'A fazer', position: 0, cards: [{ id: 1, laneId: 1, title: 'Cartão claro', description: 'texto', position: 0 }] },
        { id: 2, name: 'Feito', position: 1, cards: [] },
      ],
    }),
  }));
  await page.goto(quadroUrl(projeto));
  await expect(page.getByRole('button', { name: /^Cartão claro/ })).toBeVisible();
  const razao = (seletor: string, propriedade: 'color' | 'borderTopColor' = 'color') => page.locator(seletor).first().evaluate((node, prop) => {
    // `rgb(…)`/`rgba(…)` em 0–255; `color(srgb r g b / a)` (o que o color-mix devolve) em 0–1.
    const canais = (cor: string) => {
      const numeros = cor.replace(/^color\(srgb/, '').match(/[\d.]+/g)!.map(Number);
      return cor.startsWith('color(') ? numeros.map((n, i) => (i < 3 ? n * 255 : n)) : numeros;
    };
    const luz = (cor: string) => canais(cor).slice(0, 3).map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }).reduce((soma, c, i) => soma + c * [0.2126, 0.7152, 0.0722][i], 0);
    // O fundo que se vê: compõe os fundos semitransparentes (o véu da barra lateral) sobre o primeiro opaco abaixo deles.
    const solido = (el: Element | null) => {
      const camadas: number[][] = [];
      let atual = el;
      while (atual) {
        const [r = 0, g = 0, b = 0, a = 1] = canais(getComputedStyle(atual).backgroundColor);
        if (a > 0) camadas.push([r, g, b, a]);
        if (a >= 1) break;
        atual = atual.parentElement;
      }
      if (!camadas.length || camadas.at(-1)![3]! < 1) camadas.push([...canais(getComputedStyle(document.documentElement).backgroundColor).slice(0, 3), 1]);
      const [base, ...acima] = camadas.reverse();
      const [r, g, b] = acima.reduce((cor, [cr, cg, cb, ca]) => [cr! * ca! + cor[0]! * (1 - ca!), cg! * ca! + cor[1]! * (1 - ca!), cb! * ca! + cor[2]! * (1 - ca!)], base!.slice(0, 3));
      return `rgb(${r}, ${g}, ${b})`;
    };
    const [alto, baixo] = [luz(getComputedStyle(node)[prop]), luz(solido(prop === 'color' ? node : node.parentElement))].sort((a, b) => b - a);
    return (alto + 0.05) / (baixo + 0.05);
  }, propriedade);

  expect(await tema(page)).toBe('light');
  for (const seletor of ['.kanban-lane-name', '.kanban-lane-count', '.kanban-lane-empty', '.kanban-card', '.app-nav-link[aria-current="page"]', '[data-status]']) {
    expect(await razao(seletor), seletor).toBeGreaterThanOrEqual(4.5);
  }
  // Os projetos ficam no menu "Kanban" da barra lateral.
  await abrirKanban(page);
  for (const seletor of ['.project-link[aria-current="page"]', '.project-link:not([aria-current="page"])', '.project-link:not([aria-current="page"]) .project-link-count']) {
    expect(await razao(seletor), seletor).toBeGreaterThanOrEqual(4.5);
  }
  await fecharMenu(page);
  // Sem borda (pedido do dono): o cartão se distingue da raia pelo fundo.
  const fundo = (seletor: string) => page.locator(seletor).first().evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(await fundo('.kanban-card'), 'fundo do cartão').not.toBe(await fundo('.kanban-lane'));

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
    const fundo = getComputedStyle(node.closest('[role="dialog"]')!).backgroundColor;
    const [alto, baixo] = [luz(getComputedStyle(node, '::placeholder').color), luz(fundo)].sort((a, b) => b - a);
    return (alto + 0.05) / (baixo + 0.05);
  });
  expect(placeholder, 'placeholder do título').toBeGreaterThanOrEqual(4.5);
});
