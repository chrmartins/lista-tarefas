import { randomUUID } from 'node:crypto';
import { expect, type Locator, type Page } from '@playwright/test';
import { test } from './conta.js';

// Alvos de toque (DESIGN.md): medidos pela caixa (boundingBox), nunca pelo estilo computado.
// No toque (pointer: coarse): Detalhes >= 32 px e botões do painel >= 36 px. No mouse, só o piso de 24 px.

const TITULO_LONGO = 'Preparar a apresentação trimestral com todos os números consolidados de todas as regiões do país';

async function cria(page: Page, title: string, extra: Record<string, unknown> = {}) {
  const hoje = (await page.getByRole('navigation', { name: 'Navegação do dia' }).locator('time').getAttribute('datetime'))!;
  const resposta = await page.request.post('/api/todos', { data: { title, plannedDate: hoje, ...extra } });
  expect(resposta.ok()).toBeTruthy();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: title })).toBeVisible();
}

async function caixa(alvo: Locator, nome: string) {
  await expect(alvo, nome).toBeVisible();
  const c = await alvo.boundingBox();
  expect(c, nome).not.toBeNull();
  return c!;
}

async function semRolagemHorizontal(alvo: Locator, nome: string) {
  const [scrollWidth, clientWidth] = await alvo.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(scrollWidth, `${nome}: scrollWidth`).toBeLessThanOrEqual(clientWidth);
}

async function emToque(page: Page) {
  expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
}

test.describe('toque', () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const largura of [375, 320]) {
    test.describe(`${largura} px`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: largura, height: 800 });
        await page.goto('/');
        await emToque(page);
      });

      test('CA-15: o botão Abrir menu é só o ícone, mede ao menos 44 x 44 e o título vem logo depois', async ({ page }) => {
        const botao = page.getByRole('button', { name: 'Abrir menu' });
        const c = await caixa(botao, 'Abrir menu');
        expect(c.width, 'largura').toBeGreaterThanOrEqual(44);
        expect(c.height, 'altura').toBeGreaterThanOrEqual(44);
        expect((await botao.innerText()).trim(), 'sem texto visível').toBe('');
        await expect(botao.locator('svg')).toHaveCount(1);
        const titulo = await caixa(page.getByRole('heading', { level: 1, name: 'Fluxo' }), 'título');
        const folga = titulo.x - (c.x + c.width);
        expect(folga, `o título começa ${folga} px depois do botão`).toBeGreaterThanOrEqual(0);
        expect(folga, `o título começa ${folga} px depois do botão`).toBeLessThanOrEqual(16);
      });

      if (largura === 375) {
        test('CA-1: no Dia, Detalhes mede ao menos 32 x 32', async ({ page }) => {
          const titulo = `Toque ${randomUUID()}`;
          await cria(page, titulo);
          const c = await caixa(page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) }), 'Detalhes');
          expect(c.width, 'largura').toBeGreaterThanOrEqual(32);
          expect(c.height, 'altura').toBeGreaterThanOrEqual(32);
        });

        test('CA-2: na Semana, Detalhes mede ao menos 32 x 32, com e sem descrição', async ({ page }) => {
          const sem = `Toque sem ${randomUUID()}`;
          const com = `Toque com ${randomUUID()}`;
          await cria(page, sem);
          await cria(page, com, { description: 'Uma descrição' });
          await page.getByRole('button', { name: 'Semana', exact: true }).click();
          await expect(page.locator('.week-day')).toHaveCount(7);
          for (const titulo of [sem, com]) {
            const c = await caixa(page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) }), titulo);
            expect(c.width, `${titulo}: largura`).toBeGreaterThanOrEqual(32);
            expect(c.height, `${titulo}: altura`).toBeGreaterThanOrEqual(32);
          }
        });

        test('CA-3: Editar, Salvar e Cancelar medem ao menos 36 px de altura', async ({ page }) => {
          const titulo = `Toque painel ${randomUUID()}`;
          await cria(page, titulo);
          await page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) }).click();
          const painel = page.getByRole('region', { name: `Detalhes de ${titulo}` });
          expect.soft((await caixa(painel.getByRole('button', { name: 'Editar' }), 'Editar')).height, 'Editar').toBeGreaterThanOrEqual(36);
          await painel.getByRole('button', { name: 'Editar' }).click();
          for (const nome of ['Salvar', 'Cancelar']) {
            expect.soft((await caixa(painel.getByRole('button', { name: nome }), nome)).height, nome).toBeGreaterThanOrEqual(36);
          }
        });

        test('CA-4: Excluir e Cancelar da confirmação medem ao menos 36 px, pela linha e pelo painel', async ({ page }) => {
          const titulo = `Toque excluir ${randomUUID()}`;
          await cria(page, titulo);
          const confirmacao = page.getByRole('alertdialog', { name: 'Excluir esta tarefa?' });
          await page.getByRole('button', { name: `Excluir ${titulo}` }).click();
          for (const nome of ['Excluir', 'Cancelar']) {
            expect.soft((await caixa(confirmacao.getByRole('button', { name: nome }), `linha ${nome}`)).height, `linha ${nome}`).toBeGreaterThanOrEqual(36);
          }
          await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
          await expect(confirmacao).toHaveCount(0);

          await page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) }).click();
          await page.getByRole('button', { name: `Excluir ${titulo}` }).click();
          const noPainel = page.getByRole('region', { name: `Detalhes de ${titulo}` }).getByRole('alertdialog', { name: 'Excluir esta tarefa?' });
          for (const nome of ['Excluir', 'Cancelar']) {
            expect.soft((await caixa(noPainel.getByRole('button', { name: nome }), `painel ${nome}`)).height, `painel ${nome}`).toBeGreaterThanOrEqual(36);
          }
        });

        test('CA-9: o aviso Descartar alterações? mede ao menos 36 px de altura em Descartar e Continuar editando', async ({ page }) => {
          const titulo = `Toque descartar ${randomUUID()}`;
          await cria(page, titulo);
          const abrir = page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) });
          await abrir.click();
          const painel = page.getByRole('region', { name: `Detalhes de ${titulo}` });
          await painel.getByRole('button', { name: 'Editar' }).click();
          await painel.getByLabel('Título').fill(`${titulo} rascunho`);
          await abrir.click();
          const aviso = painel.getByRole('alertdialog', { name: 'Descartar alterações?' });
          for (const nome of ['Descartar', 'Continuar editando']) {
            expect.soft((await caixa(aviso.getByRole('button', { name: nome }), nome)).height, nome).toBeGreaterThanOrEqual(36);
          }
        });
      }

      if (largura === 320) {
        test('CA-5 e CA-6: sem rolagem horizontal, Detalhes e lixeira na linha do título, Salvar e Cancelar cabem', async ({ page }) => {
          const titulo = `${TITULO_LONGO} ${randomUUID()}`;
          await cria(page, titulo);
          const linha = page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: titulo }) });
          const abrirDetalhes = page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) });

          await test.step('no Dia, com Detalhes fechado', async () => {
            await semRolagemHorizontal(linha, 'linha');
            await semRolagemHorizontal(page.locator('html'), 'página');
            const botao = page.getByRole('button', { name: `Excluir ${titulo}` });
            const [d, l, t] = await Promise.all([
              caixa(abrirDetalhes, 'Detalhes'),
              caixa(botao, 'lixeira'),
              caixa(linha.getByText(titulo).first(), 'título'),
            ]);
            // mesma linha do título: o centro vertical de Detalhes e da lixeira cai dentro da altura do título
            for (const [nome, c] of [['Detalhes', d], ['lixeira', l]] as const) {
              const centro = c.y + c.height / 2;
              expect(centro, nome).toBeGreaterThanOrEqual(t.y - 2);
              expect(centro, nome).toBeLessThanOrEqual(t.y + t.height + 2);
            }
          });

          await test.step('no Dia, com Detalhes aberto e em edição', async () => {
            await abrirDetalhes.click();
            const painel = page.getByRole('region', { name: `Detalhes de ${titulo}` });
            await semRolagemHorizontal(linha, 'linha aberta');
            await painel.getByRole('button', { name: 'Editar' }).click();
            await semRolagemHorizontal(painel, 'painel em edição');
            const painelCaixa = await caixa(painel, 'painel');
            for (const nome of ['Salvar', 'Cancelar']) {
              const c = await caixa(painel.getByRole('button', { name: nome }), nome);
              expect(c.x, nome).toBeGreaterThanOrEqual(painelCaixa.x);
              expect(c.x + c.width, nome).toBeLessThanOrEqual(painelCaixa.x + painelCaixa.width + 1);
            }
            await painel.getByRole('button', { name: 'Cancelar' }).click();
          });

          await test.step('na Semana', async () => {
            await page.getByRole('button', { name: 'Semana', exact: true }).click();
            await expect(page.locator('.week-day')).toHaveCount(7);
            const naSemana = page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: titulo }) });
            await semRolagemHorizontal(naSemana, 'linha da semana');
            await semRolagemHorizontal(page.locator('html'), 'página da semana');
          });
        });
      }
    });
  }
});

test.describe('mouse', () => {
  test('CA-7: no mouse a 1280 px, os botões medem ao menos 24 px de altura e de largura', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(false);
    const titulo = `Mouse ${randomUUID()}`;
    await cria(page, titulo);
    const medir = async (alvo: Locator, nome: string) => {
      const c = await caixa(alvo, nome);
      expect(c.height, `${nome}: altura`).toBeGreaterThanOrEqual(24);
      expect(c.width, `${nome}: largura`).toBeGreaterThanOrEqual(24);
    };
    await medir(page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) }), 'Detalhes');
    await page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) }).click();
    const painel = page.getByRole('region', { name: `Detalhes de ${titulo}` });
    await medir(painel.getByRole('button', { name: 'Editar' }), 'Editar');
    await painel.getByRole('button', { name: 'Editar' }).click();
    await medir(painel.getByRole('button', { name: 'Salvar' }), 'Salvar');
    await medir(painel.getByRole('button', { name: 'Cancelar' }), 'Cancelar (edição)');
    await painel.getByRole('button', { name: 'Cancelar' }).click();
    await page.getByRole('button', { name: `Excluir ${titulo}` }).click();
    const confirmacao = page.getByRole('alertdialog', { name: 'Excluir esta tarefa?' });
    await medir(confirmacao.getByRole('button', { name: 'Excluir' }), 'Excluir');
    await medir(confirmacao.getByRole('button', { name: 'Cancelar' }), 'Cancelar (confirmação)');
  });
});
