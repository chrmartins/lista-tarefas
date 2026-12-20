import { expect, type Page } from '@playwright/test';
import { test } from './conta.js';
import { criarProjeto, quadroDe, quadroUrl } from './projetos.js';

// O que só o navegador prova: o painel dos menus ⋯ do quadro aparece inteiro, sem ser cortado pela faixa que rola.

async function ultimoItemInteiro(page: Page, botao: ReturnType<Page['getByRole']>, ultimo: string) {
  await botao.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await botao.click();
  const item = page.getByRole('button', { name: ultimo });
  await expect(item).toBeVisible();
  const caixa = (await item.boundingBox())!;
  const janela = page.viewportSize()!;
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.y).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(janela.width);
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(janela.height);
  // Quem está no centro do item é o próprio item: nada o corta nem o cobre.
  const noCentro = await item.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  expect(noCentro).toBe(true);
  // O painel não pode ficar preso na faixa do quadro (que rolaria só por dentro para mostrá-lo).
  const rolagem = await page.locator('.kanban-board').evaluate((el) => ({ fora: el.scrollHeight - el.clientHeight, topo: el.scrollTop }));
  expect(rolagem.fora).toBeLessThanOrEqual(0);
  expect(rolagem.topo).toBe(0);
}

for (const largura of [1280, 375]) {
  test.describe(`${largura} px`, () => {
    test.use({ viewport: { width: largura, height: largura === 1280 ? 800 : 812 } });

    test(`CA-10: o menu do último cartão da última raia aparece inteiro (${largura} px)`, async ({ page, request }) => {
      const projeto = await criarProjeto(request);
      const quadro = await quadroDe(request, projeto.id);
      const ultima = quadro.lanes.at(-1)!;
      const titulo = `Menu ${Date.now()}`;
      await request.post(`/api/kanban/lanes/${ultima.id}/cards`, { data: { title: titulo } });
      await page.goto(quadroUrl(projeto));
      const cartao = page.getByRole('region', { name: ultima.name }).getByRole('listitem').filter({ hasText: titulo });
      await ultimoItemInteiro(page, cartao.getByRole('button', { name: 'Ações do cartão' }), 'Descer');
    });

    test(`CA-5: o menu do projeto aparece inteiro (${largura} px)`, async ({ page, request }) => {
      const projeto = await criarProjeto(request);
      await page.goto(quadroUrl(projeto));
      await expect(page.getByRole('region', { name: 'A fazer' })).toBeVisible();
      await ultimoItemInteiro(page, page.getByRole('button', { name: 'Ações do projeto' }), 'Renomear');
    });

    test(`CA-10: o menu da raia aparece inteiro (${largura} px)`, async ({ page, request }) => {
      const projeto = await criarProjeto(request);
      const quadro = await quadroDe(request, projeto.id);
      await page.goto(quadroUrl(projeto));
      const regiao = page.getByRole('region', { name: quadro.lanes.at(-1)!.name });
      await ultimoItemInteiro(page, regiao.getByRole('button', { name: 'Ações da raia' }), 'Apagar raia');
    });
  });
}
