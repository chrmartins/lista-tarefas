import type Stripe from 'stripe';
import { StripeGatewayReal } from './stripe.gateway.js';

const VARIAVEIS = { STRIPE_SECRET_KEY: 'sk_test_falsa', STRIPE_WEBHOOK_SECRET: 'whsec_falso', STRIPE_PRICE_ID: 'price_teste', APP_URL: 'https://fluxo.teste' };

/** O SDK trocado por espiões: o que a classe real manda à Stripe, sem rede. */
function gatewayComSdk() {
  const sdk = {
    checkout: { sessions: { create: vi.fn().mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/abc' }) } },
    billingPortal: { sessions: { create: vi.fn().mockResolvedValue({ url: 'https://billing.stripe.com/p/abc' }) } },
  };
  class Gateway extends StripeGatewayReal {
    protected override criarSdk(): Stripe {
      return sdk as unknown as Stripe;
    }
  }
  return { gateway: new Gateway(), sdk };
}

describe('StripeGatewayReal', () => {
  const original = Object.fromEntries(Object.keys(VARIAVEIS).map((nome) => [nome, process.env[nome]]));
  beforeEach(() => void Object.assign(process.env, VARIAVEIS));
  afterEach(() => {
    for (const [nome, valor] of Object.entries(original)) {
      if (valor === undefined) delete process.env[nome];
      else process.env[nome] = valor;
    }
  });

  const novo = { clienteId: 'cus_1', contaId: 7, precoId: 'price_teste', sucessoUrl: 'https://fluxo.teste/assinatura?retorno=ok', cancelUrl: 'https://fluxo.teste/assinatura?retorno=cancelado' };

  it('CA-1: a sessão é de assinatura, só com cartão, o preço da configuração, o cliente, a conta e as voltas', async () => {
    const { gateway, sdk } = gatewayComSdk();
    const url = await gateway.criarCheckout({ ...novo, trialEnd: 1_800_000_000 });

    expect(url).toBe('https://checkout.stripe.com/c/pay/abc');
    expect(sdk.checkout.sessions.create).toHaveBeenCalledWith({
      mode: 'subscription',
      customer: 'cus_1',
      client_reference_id: '7',
      allowed_payment_method_types: ['card'],
      line_items: [{ price: 'price_teste', quantity: 1 }],
      subscription_data: { trial_end: 1_800_000_000 },
      success_url: novo.sucessoUrl,
      cancel_url: novo.cancelUrl,
    });
  });

  it('CA-3: sem trial_end a sessão não leva subscription_data (cobrança imediata)', async () => {
    const { gateway, sdk } = gatewayComSdk();
    await gateway.criarCheckout(novo);
    expect(sdk.checkout.sessions.create.mock.calls[0]![0]).not.toHaveProperty('subscription_data');
  });

  it('CA-6: o portal leva o cliente e a volta', async () => {
    const { gateway, sdk } = gatewayComSdk();
    expect(await gateway.criarPortal('cus_1', 'https://fluxo.teste/tarefas')).toBe('https://billing.stripe.com/p/abc');
    expect(sdk.billingPortal.sessions.create).toHaveBeenCalledWith({ customer: 'cus_1', return_url: 'https://fluxo.teste/tarefas' });
  });

  it('CA-9: sessão sem URL é falha', async () => {
    const { gateway, sdk } = gatewayComSdk();
    sdk.checkout.sessions.create.mockResolvedValue({ url: null });
    await expect(gateway.criarCheckout(novo)).rejects.toThrow('URL do checkout');
  });
});
