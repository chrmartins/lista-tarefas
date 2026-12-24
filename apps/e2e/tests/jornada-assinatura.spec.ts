import { createHmac } from 'node:crypto';
import { expect, request as playwrightRequest } from '@playwright/test';
import type { Conta } from '@lista-tarefas/contracts';
import { testDatabaseUrl, vencerGratis } from '../../api/scripts/test-db.mjs';
import { ipUnico, test } from './conta.js';

const API_PORT = Number(process.env.API_PORT ?? 3001);
// O mesmo valor que o playwright.config.ts dá ao servidor de teste da API.
const SEGREDO = 'whsec_falso';
const DIA = 24 * 60 * 60;

test.use({ extraHTTPHeaders: ipUnico() });

/** O cabeçalho que a Stripe manda: o HMAC do carimbo e do corpo exatamente como seguem. */
const assinar = (payload: string) => {
  const t = Math.floor(Date.now() / 1000);
  return `t=${t},v1=${createHmac('sha256', SEGREDO).update(`${t}.${payload}`).digest('hex')}`;
};

test('Jornada: assinatura', async ({ page, baseURL }) => {
  const barra = page.getByRole('navigation', { name: 'Principal' });
  // O painel do menu da conta é um portal (`role="menu"`), fora da barra.
  const menu = page.getByRole('menu');
  // As páginas da Stripe não existem nos testes: o navegador chega a elas e recebe uma página qualquer.
  await page.route('https://checkout.stripe.test/**', (rota) => rota.fulfill({ contentType: 'text/html', body: '<h1>Checkout da Stripe</h1>' }));
  await page.route('https://portal.stripe.test/**', (rota) => rota.fulfill({ contentType: 'text/html', body: '<h1>Portal da Stripe</h1>' }));

  await page.goto('/tarefas');
  const conta = (await (await page.request.get('/api/auth/eu')).json()) as Conta;
  const cliente = `cus_falso_${conta.id}`;

  await test.step('CA-1: a conta nova vê o prazo grátis e o botão de assinar no menu', async () => {
    await barra.getByRole('button', { name: conta.nome }).click();
    await expect(menu.getByText(/^Grátis até \d{2}\/\d{2}$/)).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Gerenciar assinatura' })).toHaveCount(0);
  });

  const titulo = `Tarefa que já existia ${Date.now()}`;
  const principal = page.getByRole('main');
  const aviso = principal.getByText('Seu período grátis acabou. Seus dados estão aqui: assine para voltar a editar.');

  await test.step('CA-1, CA-2: vencido o grátis, o aviso aparece, as tarefas continuam à vista e nada se cria', async () => {
    // A data de hoje entra depois da hidratação: espera ela existir antes de lê-la.
    const dia = page.getByRole('navigation', { name: 'Navegação do dia' }).locator('time');
    await expect(dia).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
    const hoje = (await dia.getAttribute('datetime'))!;
    expect((await page.request.post('/api/todos', { data: { title: titulo, plannedDate: hoje } })).ok()).toBeTruthy();
    await vencerGratis(testDatabaseUrl('e2e'), conta.email);
    await page.goto('/tarefas');
    await expect(aviso).toBeVisible();
    await expect(principal.getByRole('checkbox', { name: titulo })).toBeDisabled();
    await expect(page.getByLabel('Nova tarefa')).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Adicionar' })).toBeDisabled();
    await expect(principal.getByRole('button', { name: `Excluir ${titulo}` })).toHaveCount(0);
  });

  await test.step('CA-1: "Assinar por R$ 9,90/mês" do aviso leva ao checkout', async () => {
    await principal.getByRole('button', { name: 'Assinar por R$ 9,90/mês' }).click();
    await expect(page).toHaveURL(`https://checkout.stripe.test/c?cliente=${cliente}`);
    await page.goto('/tarefas');
    await expect(aviso).toBeVisible();
  });

  await test.step('CA-3: "Assinar por R$ 9,90/mês" leva à página do checkout', async () => {
    // A página foi recarregada: o menu da conta voltou fechado.
    await barra.getByRole('button', { name: conta.nome }).click();
    await menu.getByRole('menuitem', { name: 'Assinar por R$ 9,90/mês' }).click();
    await expect(page).toHaveURL(`https://checkout.stripe.test/c?cliente=${cliente}`);
    await expect(page.getByRole('heading', { name: 'Checkout da Stripe' })).toBeVisible();
  });

  await test.step('CA-7: de volta, a página confirma quando o evento assinado da Stripe chega pelo web', async () => {
    await page.goto('/assinatura?retorno=ok');
    await expect(page.getByRole('heading', { name: 'Assinatura' })).toBeVisible();
    await expect(page.getByText('Confirmando pagamento…')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);

    const controle = await playwrightRequest.newContext({ baseURL: `http://localhost:${API_PORT}` });
    const fim = Math.floor(Date.now() / 1000) + 30 * DIA;
    expect((await controle.post('/falso/assinaturas', {
      data: { cliente, assinaturas: [{ id: `sub_${conta.id}`, status: 'active', criadaEm: Math.floor(Date.now() / 1000), cancelaNoFimDoPeriodo: false, cancelaEm: null, fimDoPeriodo: fim }] },
    })).status()).toBe(204);
    await controle.dispose();
    const payload = JSON.stringify({ id: `evt_${Date.now()}_${conta.id}`, object: 'event', type: 'customer.subscription.updated', data: { object: { customer: cliente } } });
    // Sem cookie: quem chama é a Stripe.
    const stripe = await playwrightRequest.newContext({ baseURL, extraHTTPHeaders: ipUnico() });
    expect((await stripe.post('/api/stripe/webhook', { data: payload, headers: { 'content-type': 'application/json', 'stripe-signature': assinar(payload) } })).status()).toBe(200);
    await stripe.dispose();

    await expect(page.getByText('Assinatura confirmada.')).toBeVisible();
  });

  await test.step('CA-1: "Voltar ao app" abre o app e o menu mostra a assinatura ativa, sem "Assinar"', async () => {
    await page.getByRole('link', { name: 'Voltar ao app' }).click();
    await expect(page).toHaveURL(/\/tarefas$/);
    await barra.getByRole('button', { name: conta.nome }).click();
    await expect(menu.getByText(/^Assinatura ativa · renova em \d{2}\/\d{2}$/)).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: /^Assinar/ })).toHaveCount(0);
  });

  await test.step('CA-6: com a assinatura ativa o aviso some, os controles voltam e uma tarefa nova entra', async () => {
    await expect(aviso).toHaveCount(0);
    const campo = page.getByLabel('Nova tarefa');
    await expect(campo).toBeEnabled();
    await expect(principal.getByRole('checkbox', { name: titulo })).toBeEnabled();
    const nova = `Tarefa depois de assinar ${Date.now()}`;
    await campo.pressSequentially(nova, { delay: 20 });
    await campo.press('Enter');
    await expect(principal.getByRole('checkbox', { name: nova })).toBeVisible();
  });

  await test.step('CA-4: "Gerenciar assinatura" leva ao portal', async () => {
    await menu.getByRole('menuitem', { name: 'Gerenciar assinatura' }).click();
    await expect(page).toHaveURL(`https://portal.stripe.test/p?cliente=${cliente}`);
    await expect(page.getByRole('heading', { name: 'Portal da Stripe' })).toBeVisible();
  });
});
