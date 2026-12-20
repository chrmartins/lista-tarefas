import { expect, type Page } from '@playwright/test';
import { test } from './conta.js';

// A agenda abre sem pular: o que o servidor manda (antes de saber o dia) já ocupa o lugar do que chega depois.
// Só o navegador mede o salto (Cumulative Layout Shift); o "bom" do Web Vitals é até 0,1, aqui o limite é 0,05.

const LIMITE = 0.05;

function hoje() {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
}

/** Responde as leituras de tarefas com atraso (o carregando fica à vista) e com tarefas de hoje (o Filtros aparece). */
async function simular(page: Page) {
  const dia = hoje();
  const tarefas = [1, 2, 3].map((id) => ({
    id, title: `Tarefa ${id}`, done: false, createdAt: `${dia}T08:00:00.000Z`, plannedDate: dia, priority: 'media',
  }));
  await page.route('**/api/todos**', async (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ status: 500 });
    await new Promise((resolve) => setTimeout(resolve, 600));
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(tarefas) });
  });
}

/** Soma os saltos sem ação da pessoa desde o começo da página. */
async function observarSaltos(page: Page) {
  await page.addInitScript(() => {
    const janela = window as Window & { __saltos?: number[] };
    janela.__saltos = [];
    new PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!entrada.hadRecentInput) janela.__saltos?.push(entrada.value);
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
}

const totalDosSaltos = (page: Page) =>
  page.evaluate(() => ((window as Window & { __saltos?: number[] }).__saltos ?? []).reduce((soma, valor) => soma + valor, 0));

for (const [nome, tela] of [
  ['desktop', { viewport: { width: 1280, height: 800 } }],
  ['celular', { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }],
] as const) {
  test.describe(`agenda no ${nome}`, () => {
    test.use(tela);

    test(`CA-1: abrir /tarefas no ${nome} não faz a tela pular (salto acumulado abaixo de ${LIMITE})`, async ({ page }) => {
      await simular(page);
      await observarSaltos(page);
      await page.goto('/tarefas');
      await expect(page.getByRole('checkbox', { name: 'Tarefa 1' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Filtros' })).toBeVisible();
      // O último salto pode chegar um quadro depois da lista.
      await page.waitForTimeout(500);
      expect(await totalDosSaltos(page)).toBeLessThan(LIMITE);
    });
  });
}

test('CA-2: antes de saber o dia, a faixa já ocupa o lugar dos sete dias e o Filtros guardado fica fora da vista e do teclado', async ({ browser, storageState }) => {
  // Sem JavaScript, a página é exatamente o que o servidor manda.
  const contexto = await browser.newContext({ storageState, javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  const page = await contexto.newPage();
  await page.goto('/tarefas');
  const faixa = page.locator('.day-strip[data-placeholder]');
  await expect(faixa.locator('.day-strip-day')).toHaveCount(7);
  expect((await faixa.boundingBox())?.height).toBeGreaterThan(40);
  await expect(page.locator('.filters-slot')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Filtros' })).toHaveCount(0);
  await contexto.close();
});
