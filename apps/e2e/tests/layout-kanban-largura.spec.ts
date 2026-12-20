import { expect, type Page } from '@playwright/test';
import { test } from './conta.js';

// O que só o navegador prova: as raias esticam na largura do quadro (CA-15). O quadro vem simulado, para
// ter 3 ou 10 raias sem mexer nos dados reais (o limite é de 10 raias).

function quadro(total: number) {
  return { lanes: Array.from({ length: total }, (_, i) => ({ id: i + 1, name: `Raia ${i + 1}`, cards: [] })) };
}

async function simular(page: Page, total: number, segurar?: Promise<void>) {
  await page.route('**/api/kanban/boards/1', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    if (segurar) await segurar;
    await route.fulfill({ json: quadro(total) });
  });
}

// 20rem em pixels (o rem do projeto não é 16 px).
const vinteRem = (page: Page) => page.evaluate(() => 20 * parseFloat(getComputedStyle(document.documentElement).fontSize));

const larguras = (page: Page, seletor: string) =>
  page.locator(seletor).evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x, w: r.width, direita: r.right })));

test.describe('raias esticadas (1280 px)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('CA-15: com 3 raias, dividem a largura por igual e a última termina na borda direita do "+ Novo cartão"', async ({ page }) => {
    await simular(page, 3);
    await page.goto('/kanban/1');
    await expect(page.getByRole('region')).toHaveCount(3);
    const raias = await larguras(page, '.kanban-lane');
    expect(raias).toHaveLength(3);
    for (const raia of raias) expect(Math.abs(raia.w - raias[0].w), 'mesma largura').toBeLessThanOrEqual(1);
    expect(raias[0].w).toBeGreaterThan((await vinteRem(page)) + 1);
    const botao = (await page.getByRole('button', { name: /Novo cartão/ }).boundingBox())!;
    expect(Math.abs(raias[2].direita - (botao.x + botao.width)), 'última raia x botão').toBeLessThanOrEqual(1);
  });

  test('CA-15: com 10 raias, cada uma tem 20rem e o quadro rola na horizontal, não a página', async ({ page }) => {
    await simular(page, 10);
    await page.goto('/kanban/1');
    await expect(page.getByRole('region')).toHaveCount(10);
    const raias = await larguras(page, '.kanban-lane');
    for (const raia of raias) expect(Math.abs(raia.w - (await vinteRem(page)))).toBeLessThanOrEqual(1);
    const medidas = await page.evaluate(() => {
      const b = document.querySelector('.kanban-board')!;
      const d = document.documentElement;
      return { rolaQuadro: b.scrollWidth > b.clientWidth, rolaPagina: d.scrollWidth > d.clientWidth };
    });
    expect(medidas.rolaQuadro).toBe(true);
    expect(medidas.rolaPagina).toBe(false);
  });

  test('CA-15: carregando, os três blocos do esqueleto esticam como as raias', async ({ page }) => {
    let liberar: () => void = () => {};
    await simular(page, 3, new Promise<void>((resolve) => { liberar = resolve; }));
    await page.goto('/kanban/1');
    const blocos = page.locator('[data-slot="lane-skeleton"]');
    await expect(blocos).toHaveCount(3);
    const esqueleto = await larguras(page, '[data-slot="lane-skeleton"]');
    liberar();
    expect(esqueleto[0].w).toBeGreaterThan((await vinteRem(page)) + 1);
    for (const bloco of esqueleto) expect(Math.abs(bloco.w - esqueleto[0].w)).toBeLessThanOrEqual(1);
    const botao = (await page.getByRole('button', { name: /Novo cartão/ }).boundingBox())!;
    expect(Math.abs(esqueleto[2].direita - (botao.x + botao.width))).toBeLessThanOrEqual(1);
  });
});

test.describe('raias no celular (375 px)', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('CA-15: a 375 px a raia tem min(20rem, 85vw) e o quadro encaixa no início de cada raia', async ({ page }) => {
    await simular(page, 3);
    await page.goto('/kanban/1');
    await expect(page.getByRole('region')).toHaveCount(3);
    const raias = await larguras(page, '.kanban-lane');
    for (const raia of raias) expect(Math.abs(raia.w - Math.min(await vinteRem(page), 375 * 0.85))).toBeLessThanOrEqual(1);
    const encaixe = await page.locator('.kanban-board').evaluate((el) => ({
      tipo: getComputedStyle(el).scrollSnapType,
      alinha: getComputedStyle(el.querySelector('.kanban-lane')!).scrollSnapAlign,
    }));
    expect(encaixe.tipo).toContain('x mandatory');
    expect(encaixe.alinha).toBe('start');
  });
});
