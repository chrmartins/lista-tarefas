import { createHmac } from 'node:crypto';
import { expect, request as playwrightRequest, test } from '@playwright/test';
import type { Conta } from '@lista-tarefas/contracts';
import { contaNova, ipUnico } from './conta.js';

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

test('CA-9: o evento assinado, enviado pela porta do web, chega à API byte a byte e muda a situação da conta', async ({ request, baseURL }) => {
  const conta = contaNova();
  const cadastro = await request.post('/api/auth/cadastro', { data: conta });
  expect(cadastro.status()).toBe(201);
  const { id, situacao } = (await cadastro.json()) as Conta;
  expect(situacao).toBe('gratis');
  // O checkout cria o cliente da Stripe (falsa) e o grava na conta; o webhook acha a conta por ele.
  expect((await request.post('/api/assinatura/checkout')).status()).toBe(200);
  const cliente = `cus_falso_${id}`;

  const controle = await playwrightRequest.newContext({ baseURL: `http://localhost:${API_PORT}` });
  const fim = Math.floor(Date.now() / 1000) + 30 * DIA;
  expect((await controle.post('/falso/assinaturas', {
    data: { cliente, assinaturas: [{ id: `sub_${id}`, status: 'active', criadaEm: Math.floor(Date.now() / 1000), cancelaNoFimDoPeriodo: false, cancelaEm: null, fimDoPeriodo: fim }] },
  })).status()).toBe(204);
  await controle.dispose();

  // JSON formatado e com acentos: qualquer reserialização no caminho mudaria os bytes e quebraria a assinatura.
  const payload = JSON.stringify({
    id: `evt_${Date.now()}_${id}`, object: 'event', type: 'customer.subscription.updated',
    data: { object: { customer: cliente, descricao: 'Assinatura Fluxo: ação concluída, não é preciso nada mais' } },
  }, null, 2);
  // Sem cookie: quem chama é a Stripe.
  const stripe = await playwrightRequest.newContext({ baseURL, extraHTTPHeaders: ipUnico() });

  const recusado = await stripe.post('/api/stripe/webhook', { data: payload, headers: { 'content-type': 'application/json', 'stripe-signature': 'lixo' } });
  expect(recusado.status()).toBe(400);
  expect((await request.get('/api/auth/eu').then((r) => r.json()) as Conta).situacao).toBe('gratis');

  const aceito = await stripe.post('/api/stripe/webhook', { data: payload, headers: { 'content-type': 'application/json', 'stripe-signature': assinar(payload) } });
  expect(aceito.status()).toBe(200);
  await stripe.dispose();

  const eu = (await (await request.get('/api/auth/eu')).json()) as Conta;
  expect(eu).toMatchObject({ situacao: 'ativa', assinaturaAte: new Date(fim * 1000).toISOString() });
});
