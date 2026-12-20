import { expect, type Locator, type Page } from '@playwright/test';
import { test } from './conta.js';

// Contraste do Mural nos dois temas, medido contra o fundo sólido real (razão, nunca a cor exata).

const CORES = ['amarelo', 'rosa', 'menta', 'ceu', 'pessego'] as const;

const recados = CORES.map((color, i) => ({
  id: i + 1, text: `Recado ${color}`, color, x: 2 + i * 16, y: 2, width: 14, height: 14, z: i + 1, position: i,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
}));

/** Razão de contraste entre a cor do texto e o primeiro fundo sólido do elemento ou de um ancestral. */
const razao = (alvo: Locator) => alvo.evaluate((node) => {
  // `color-mix` sai como `color(srgb r g b)`, de 0 a 1; o resto, como `rgb()`, de 0 a 255.
  const canais = (cor: string) => {
    const numeros = cor.match(/[\d.]+/g)!.map(Number);
    return cor.startsWith('color(srgb') ? [...numeros.slice(0, 3).map((c) => c * 255), ...numeros.slice(3)] : numeros;
  };
  const luz = (cor: string) => canais(cor).slice(0, 3).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }).reduce((soma, c, i) => soma + c * [0.2126, 0.7152, 0.0722][i], 0);
  let atual: Element | null = node;
  let fundo = getComputedStyle(document.documentElement).backgroundColor;
  while (atual) {
    const cor = getComputedStyle(atual).backgroundColor;
    if ((canais(cor)[3] ?? 1) > 0) { fundo = cor; break; }
    atual = atual.parentElement;
  }
  const [alto, baixo] = [luz(getComputedStyle(node).color), luz(fundo)].sort((a, b) => b - a);
  return (alto + 0.05) / (baixo + 0.05);
});

async function abrir(page: Page, tema: 'dark' | 'light', notes: unknown[]) {
  await page.emulateMedia({ colorScheme: tema });
  await page.route('**/api/notes', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(notes) }));
  await page.goto('/mural');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe(tema);
}

for (const tema of ['dark', 'light'] as const) {
  test(`CA-8: no tema ${tema === 'dark' ? 'escuro' : 'claro'}, título, dica e vazio passam 4,5:1 e o texto passa 4,5:1 sobre as cinco cores`, async ({ page }) => {
    await abrir(page, tema, []);
    const painel = page.getByRole('region', { name: 'Mural' });
    await expect(painel.getByText('Nenhum recado ainda')).toBeVisible();
    const alvos: Array<[string, Locator]> = [
      ['título', page.getByRole('heading', { level: 2, name: 'Mural' })],
      ['dica', page.getByText('Arraste os recados para organizar; clique para editar.')],
      ['vazio', painel.getByText('Nenhum recado ainda')],
      ['caminho do vazio', painel.getByText('Use “Novo recado” para colar o primeiro.')],
    ];
    for (const [nome, alvo] of alvos) {
      expect(await razao(alvo), nome).toBeGreaterThanOrEqual(4.5);
    }

    await page.unrouteAll();
    await abrir(page, tema, recados);
    for (const color of CORES) {
      const texto = page.getByRole('article', { name: `Recado ${color}` }).getByText(`Recado ${color}`);
      await expect(texto).toBeVisible();
      expect(await razao(texto), `texto sobre ${color}`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

for (const tema of ['dark', 'light'] as const) {
  test(`CA-9: no tema ${tema === 'dark' ? 'escuro' : 'claro'}, as riscas da alça "Redimensionar recado" passam 3:1 sobre as cinco cores`, async ({ page }) => {
    await abrir(page, tema, recados);
    for (const color of CORES) {
      const alca = page.getByRole('article', { name: `Recado ${color}` }).getByRole('button', { name: 'Redimensionar recado' });
      await expect(alca).toBeVisible();
      expect(await razao(alca), `riscas sobre ${color}`).toBeGreaterThanOrEqual(3);
    }
  });
}
