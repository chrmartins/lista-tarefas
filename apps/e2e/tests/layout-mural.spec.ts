import { expect, type Page } from '@playwright/test';
import { test } from './conta.js';

// O que só o navegador prova no Mural: o recado encostado no mural estreito, o painel que cresce e o texto cortado.

const REM = 12.8;
const recado = (id: number, extra: Record<string, unknown>) => ({
  id, text: `Recado ${id}`, color: 'amarelo', x: 2, y: 2, width: 14, height: 14, z: id, position: id - 1,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', ...extra,
});

/** Responde o GET com os recados e guarda qualquer outro pedido ao mural. */
async function simular(page: Page, notes: unknown[]) {
  const escritas: string[] = [];
  await page.route('**/api/notes**', (route) => {
    if (route.request().method() !== 'GET') {
      escritas.push(`${route.request().method()} ${route.request().url()}`);
      return route.fulfill({ status: 500 });
    }
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(notes) });
  });
  return escritas;
}

/** Caixa sem a inclinação (offset*), relativa ao painel. */
const caixa = (page: Page, nome: string) => page.getByRole('article', { name: nome }).evaluate((el: HTMLElement) => ({
  left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight,
  painelLargura: el.parentElement!.clientWidth, painelAltura: el.parentElement!.offsetHeight,
}));

test.describe('mural a 900 px', () => {
  test.use({ viewport: { width: 900, height: 800 } });

  test('CA-6: o recado salvo além da borda direita aparece inteiro, encostado nela, sem pedido à API; o salvo abaixo do fim faz o painel crescer', async ({ page }) => {
    const escritas = await simular(page, [
      recado(1, { text: 'Longe da borda', x: 90 }),
      recado(2, { text: 'Lá embaixo', x: 2, y: 60 }),
    ]);
    await page.goto('/mural');
    await expect(page.getByRole('article', { name: 'Longe da borda' })).toBeVisible();

    const longe = await caixa(page, 'Longe da borda');
    expect(longe.painelLargura, 'o mural a 900 px é mais estreito que x 90 + 14').toBeLessThan((90 + 14) * REM);
    expect(longe.left, 'começa dentro do painel').toBeGreaterThanOrEqual(0);
    expect(Math.abs(longe.left + longe.width - longe.painelLargura), `termina em ${longe.left + longe.width}, o painel em ${longe.painelLargura}`).toBeLessThanOrEqual(1);

    const embaixo = await caixa(page, 'Lá embaixo');
    expect(embaixo.top).toBeCloseTo(60 * REM, 0);
    expect(embaixo.painelAltura, 'o painel desce até o recado mais baixo + 6rem').toBeGreaterThanOrEqual(embaixo.top + embaixo.height + 6 * REM - 1);
    expect(escritas).toEqual([]);
  });

  test('CA-7: o recado de 280 caracteres em 11x11rem mantém o tamanho, corta o texto na borda e não rola nem alarga o mural', async ({ page }) => {
    // Um endereço longo sem espaço (não pode alargar o papel) e depois palavras até 280 caracteres.
    const longo = `https://exemplo.com/${'a'.repeat(60)} ${Array.from({ length: 28 }, (_, i) => `palavra${i}`).join(' ')}`.slice(0, 279) + '.';
    expect(longo).toHaveLength(280);
    await simular(page, [recado(1, { text: longo, width: 11, height: 11, x: 30 })]);
    await page.goto('/mural');
    const artigo = page.getByRole('article', { name: longo });
    await expect(artigo).toBeVisible();

    const medida = await artigo.evaluate((el: HTMLElement) => {
      const texto = el.querySelector<HTMLElement>('.note-body')!;
      texto.scrollTop = 200;
      el.scrollTop = 200;
      const painel = el.parentElement!;
      return {
        offsetLargura: el.offsetWidth,
        offsetAltura: el.offsetHeight,
        textoTransborda: texto.scrollHeight > el.offsetHeight,
        rolouTexto: texto.scrollTop,
        rolouPapel: el.scrollTop,
        fundoDoTexto: texto.offsetTop + texto.offsetHeight,
        painelRola: painel.scrollWidth > painel.clientWidth,
        paginaRola: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    expect(medida.offsetLargura, 'largura do papel (11rem)').toBeCloseTo(11 * REM, 0);
    expect(medida.offsetAltura, 'altura do papel (11rem)').toBeCloseTo(11 * REM, 0);
    expect(medida.textoTransborda, 'o texto é maior que o papel').toBe(true);
    expect(medida.fundoDoTexto, 'o texto termina na borda do papel').toBeLessThanOrEqual(medida.offsetAltura + 1);
    expect(medida.rolouTexto, 'nada rola dentro do texto').toBe(0);
    expect(medida.rolouPapel, 'nada rola dentro do papel').toBe(0);
    expect(medida.painelRola, 'o mural não ganha rolagem lateral').toBe(false);
    expect(medida.paginaRola, 'a página não ganha rolagem lateral').toBe(false);
  });
});

// Celular (375 px): a grade de 2 colunas, os menus que cabem na janela e os alvos de toque.
const grade = [
  recado(1, { text: 'Terceiro', position: 2 }),
  recado(2, { text: 'Primeiro', position: 0, width: 20, height: 18 }),
  recado(3, { text: 'Segundo', position: 1, x: 40, y: 30 }),
  recado(4, { text: 'Quarto', position: 3, width: 11, height: 11 }),
  recado(5, { text: 'Quinto', position: 4 }),
];
const artigos = (page: Page) => page.getByRole('region', { name: 'Mural' }).getByRole('article');

/**
 * O elemento inteiro dentro da janela e, no centro dele, ele mesmo (nada o corta nem o cobre). A página não pode ter
 * rolado de lado para mostrá-lo: rolar até ele esconderia um painel que passa da borda direita.
 */
async function inteiroNaJanela(page: Page, alvo: ReturnType<Page['getByRole']>, nome: string) {
  expect(await page.evaluate(() => window.scrollX), `${nome}: a página não rolou de lado`).toBe(0);
  const c = (await alvo.boundingBox())!;
  const janela = page.viewportSize()!;
  expect(c.x, `${nome}: esquerda`).toBeGreaterThanOrEqual(0);
  expect(c.y, `${nome}: topo`).toBeGreaterThanOrEqual(0);
  expect(c.x + c.width, `${nome}: direita`).toBeLessThanOrEqual(janela.width);
  expect(c.y + c.height, `${nome}: base`).toBeLessThanOrEqual(janela.height);
  expect(await alvo.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  }), `${nome}: o centro é ele mesmo`).toBe(true);
}

test.describe('mural no celular (375 px)', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('CA-1: os recados ficam em 2 colunas, na ordem de position, quadrados e da largura da coluna (também o salvo em 20x18), sem alça e sem pedido', async ({ page }) => {
    const escritas = await simular(page, grade);
    await page.goto('/mural');
    await expect(artigos(page).first()).toBeVisible();
    const nomes = await artigos(page).evaluateAll((els) => els.map((el) => document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent));
    expect(nomes).toEqual(['Primeiro', 'Segundo', 'Terceiro', 'Quarto', 'Quinto']);
    const caixas = await artigos(page).evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: r.width, h: r.height };
    }));
    expect(new Set(caixas.map((c) => c.x)).size, 'duas colunas').toBe(2);
    expect(caixas[1]!.x, 'o segundo à direita do primeiro').toBeGreaterThan(caixas[0]!.x);
    expect(caixas[0]!.y, 'na mesma linha').toBe(caixas[1]!.y);
    expect(caixas[2]!.x, 'o terceiro na coluna da esquerda').toBe(caixas[0]!.x);
    for (const [i, c] of caixas.entries()) {
      expect(Math.abs(c.w - c.h), `recado ${i + 1}: quadrado`).toBeLessThanOrEqual(1);
      expect(Math.abs(c.w - caixas[0]!.w), `recado ${i + 1}: largura da coluna`).toBeLessThanOrEqual(1);
    }
    await expect(page.getByRole('button', { name: 'Redimensionar recado' })).toHaveCount(0);
    expect(escritas).toEqual([]);
  });

  test('CA-3: "+ Novo recado" fica abaixo do título, com ao menos 44 px de altura, e a dica é a do toque', async ({ page }) => {
    await simular(page, grade);
    await page.goto('/mural');
    await expect(page.getByRole('button', { name: 'Novo recado' })).toBeVisible();
    const titulo = (await page.getByRole('heading', { level: 2, name: 'Mural' }).boundingBox())!;
    const botao = (await page.getByRole('button', { name: 'Novo recado' }).boundingBox())!;
    expect(botao.y, 'abaixo do título').toBeGreaterThanOrEqual(titulo.y + titulo.height);
    expect(botao.height, 'altura').toBeGreaterThanOrEqual(44);
    await expect(page.getByText('Toque num recado para editar; a ordem muda pelo ⋯.')).toBeVisible();
    await expect(page.getByText('Arraste os recados para organizar; clique para editar.')).toBeHidden();
  });

  test('CA-7: o ⋯ do último recado mostra o último item inteiro na janela; a barra de edição da coluna da direita cabe na janela', async ({ page }) => {
    await simular(page, grade);
    await page.goto('/mural');
    const ultimo = page.getByRole('article', { name: 'Quinto' });
    const mais = ultimo.getByRole('button', { name: 'Ações do recado' });
    await mais.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await mais.click();
    const excluir = page.getByRole('menuitem', { name: 'Excluir' });
    // O painel desce além do fim da página: rolando até ele, ele aparece inteiro (nada o corta de lado nem por baixo).
    await excluir.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await inteiroNaJanela(page, excluir, 'Excluir');
    await inteiroNaJanela(page, page.getByRole('menuitem', { name: 'Mover para o início' }), 'Mover para o início');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Segundo', exact: true }).click();
    const barra = page.getByRole('toolbar', { name: 'Edição do recado' });
    await barra.scrollIntoViewIfNeeded();
    const c = (await barra.boundingBox())!;
    expect(await page.evaluate(() => window.scrollX), 'barra: a página não rolou de lado').toBe(0);
    expect(c.x, 'barra: esquerda').toBeGreaterThanOrEqual(0);
    expect(c.x + c.width, 'barra: direita').toBeLessThanOrEqual(375);
  });

  test('CA-9: o ⋯, as cores, os botões da barra e os itens do menu têm ao menos 44 px, e a página não rola de lado', async ({ page }) => {
    await simular(page, grade);
    await page.goto('/mural');
    const artigo = page.getByRole('article', { name: 'Primeiro' });
    await expect(artigo).toBeVisible();
    const alvos: Array<[string, ReturnType<Page['getByRole']>]> = [['⋯', artigo.getByRole('button', { name: 'Ações do recado' })]];
    const medir = async () => {
      for (const [nome, alvo] of alvos.splice(0)) {
        await expect(alvo.first(), nome).toBeVisible();
        for (const [i, item] of (await alvo.all()).entries()) {
          const c = (await item.boundingBox())!;
          expect(c.height, `${nome} ${i + 1}: altura`).toBeGreaterThanOrEqual(44);
          if (nome === '⋯' || nome.startsWith('cor')) expect(c.width, `${nome} ${i + 1}: largura`).toBeGreaterThanOrEqual(44);
        }
      }
    };
    await medir();
    await artigo.getByRole('button', { name: 'Ações do recado' }).click();
    const painel = page.getByRole('group', { name: 'Mudar cor' });
    alvos.push(['cor do menu', painel.getByRole('menuitemradio')]);
    for (const nome of ['Mover para o início', 'Subir', 'Descer', 'Excluir']) alvos.push([nome, page.getByRole('menuitem', { name: nome, exact: true })]);
    await medir();
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Primeiro', exact: true }).click();
    const barra = page.getByRole('toolbar', { name: 'Edição do recado' });
    alvos.push(['cor da barra', barra.getByRole('group', { name: 'Cor do recado' }).getByRole('button')]);
    alvos.push(['Excluir da barra', barra.getByRole('button', { name: 'Excluir' })], ['Pronto', barra.getByRole('button', { name: 'Pronto' })]);
    await medir();
    const rola = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(rola, 'rolagem lateral da página').toBeLessThanOrEqual(0);
  });
});

test.describe('tablet de toque (900 px)', () => {
  test.use({ viewport: { width: 900, height: 800 }, hasTouch: true, isMobile: true });

  test('CA-2: a tela de toque larga também mostra a grade de 2 colunas, sem alça', async ({ page }) => {
    await simular(page, grade);
    await page.goto('/mural');
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    await expect(artigos(page).first()).toBeVisible();
    const caixas = await artigos(page).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().x)));
    expect(new Set(caixas).size, 'duas colunas').toBe(2);
    await expect(page.getByRole('button', { name: 'Redimensionar recado' })).toHaveCount(0);
    await expect(page.getByText('Toque num recado para editar; a ordem muda pelo ⋯.')).toBeVisible();
  });
});
