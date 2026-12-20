import { expect, type Locator, type Page } from '@playwright/test';
import { test } from './conta.js';

/** O alvo está inteiro na janela e é ele que o ponto do centro atinge. */
async function inteiroEClicavel(page: Page, alvo: Locator) {
  const caixa = (await alvo.boundingBox())!;
  const janela = page.viewportSize()!;
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.y).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(janela.width);
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(janela.height);
  expect(await alvo.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })).toBe(true);
}

const barra = (page: Page) => page.getByRole('navigation', { name: 'Principal' });
const botaoConta = (page: Page) => barra(page).getByRole('button', { name: 'Ana Souza' });

/** O botão fica colado no rodapé da barra, o painel abre para cima e inteiro. */
async function confereMenu(page: Page) {
  const botao = botaoConta(page);
  await expect(botao).toBeVisible();
  const caixaBotao = (await botao.boundingBox())!;
  const caixaBarra = (await barra(page).boundingBox())!;
  expect(Math.abs(caixaBarra.y + caixaBarra.height - (caixaBotao.y + caixaBotao.height))).toBeLessThanOrEqual(24);
  await botao.click();
  const painel = barra(page).locator('.conta-menu .menu-panel');
  await expect(painel).toBeVisible();
  const caixaPainel = (await painel.boundingBox())!;
  expect(caixaPainel.y + caixaPainel.height).toBeLessThanOrEqual(caixaBotao.y);
  expect(caixaPainel.x).toBeGreaterThanOrEqual(caixaBarra.x);
  expect(caixaPainel.x + caixaPainel.width).toBeLessThanOrEqual(caixaBarra.x + caixaBarra.width);
  await inteiroEClicavel(page, painel.getByText(/^Grátis até/));
  await inteiroEClicavel(page, painel.getByRole('button', { name: 'Sair' }));
}

test.describe('desktop (1280 px)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('CA-8: o menu da conta abre para cima, inteiro e clicável', async ({ page }) => {
    await page.goto('/tarefas');
    await confereMenu(page);
  });

  test('CA-8: com a barra rolando, o botão continua preso no rodapé', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 300 });
    await page.goto('/tarefas');
    await barra(page).evaluate((nav) => {
      const enchimento = document.createElement('div');
      enchimento.style.height = '600px';
      nav.insertBefore(enchimento, nav.lastElementChild);
    });
    await confereMenu(page);
  });
});

test.describe('celular (375 px, toque)', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test('CA-8: na gaveta o menu abre inteiro, com alvos de 44 px, e o Esc fecha só o menu', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/tarefas');
    await expect(page.getByText('API: ok')).toBeVisible();
    const hamburguer = page.getByRole('button', { name: 'Abrir menu' });
    await hamburguer.tap();
    await expect.poll(async () => (await barra(page).boundingBox())?.x).toBe(0);
    await confereMenu(page);
    for (const alvo of [botaoConta(page), barra(page).getByRole('button', { name: 'Sair' })]) {
      expect((await alvo.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press('Escape');
    await expect(barra(page).getByRole('button', { name: 'Sair' })).toHaveCount(0);
    await expect(hamburguer).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(hamburguer).toHaveAttribute('aria-expanded', 'false');
  });
});
