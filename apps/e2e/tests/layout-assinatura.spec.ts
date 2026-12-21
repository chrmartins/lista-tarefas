import { expect, type Page } from '@playwright/test';
import type { Conta } from '@lista-tarefas/contracts';
import { testDatabaseUrl, vencerGratis } from '../../api/scripts/test-db.mjs';
import { ipUnico, test } from './conta.js';
import { criarProjeto, quadroUrl } from './projetos.js';

test.use({ extraHTTPHeaders: ipUnico(), viewport: { width: 375, height: 812 } });

/** Sem rolagem lateral na página (o quadro do Kanban rola por dentro, não a página). */
const semRolagemLateral = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('CA-7: em modo leitura a 375 px o aviso cabe, o botão fica inteiro à vista e os dados que já existiam aparecem', async ({ page }) => {
  await page.goto('/tarefas');
  const conta = (await (await page.request.get('/api/auth/eu')).json()) as Conta;
  // A data de hoje entra depois da hidratação: espera ela existir antes de lê-la.
  const dia = page.getByRole('navigation', { name: 'Navegação do dia' }).locator('time');
  await expect(dia).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
  const hoje = (await dia.getAttribute('datetime'))!;
  const tarefa = `Tarefa antiga ${Date.now()}`;
  const recado = `Recado antigo ${Date.now()}`;
  const projeto = await criarProjeto(page.request);
  expect((await page.request.post('/api/todos', { data: { title: tarefa, plannedDate: hoje } })).ok()).toBeTruthy();
  expect((await page.request.post('/api/notes', { data: { text: recado, x: 2, y: 2 } })).status()).toBe(201);
  await vencerGratis(testDatabaseUrl('e2e'), conta.email);

  const aviso = page.getByRole('main').getByText('Seu período grátis acabou. Seus dados estão aqui: assine para voltar a editar.');
  const botao = page.getByRole('main').getByRole('button', { name: 'Assinar por R$ 9,90/mês' });
  const confere = async (conteudo: () => Promise<void>) => {
    await expect(aviso).toBeVisible();
    await conteudo();
    expect(await semRolagemLateral(page)).toBe(true);
    const caixa = (await botao.boundingBox())!;
    const janela = page.viewportSize()!;
    expect(caixa.x).toBeGreaterThanOrEqual(0);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(janela.width);
    expect(caixa.y).toBeGreaterThanOrEqual(0);
    expect(caixa.y + caixa.height).toBeLessThanOrEqual(janela.height);
    expect(await botao.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })).toBe(true);
  };

  await page.goto('/tarefas');
  await confere(() => expect(page.getByRole('checkbox', { name: tarefa })).toBeVisible());
  await page.goto('/mural');
  await confere(() => expect(page.getByRole('button', { name: recado })).toBeVisible());
  await page.goto(quadroUrl(projeto));
  await confere(() => expect(page.getByRole('region', { name: 'A fazer' })).toBeVisible());
});
