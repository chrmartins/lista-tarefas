import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { lerConfigStripe } from './config.js';

export interface NovoCliente {
  nome: string;
  email: string;
  contaId: number;
}

export interface NovoCheckout {
  clienteId: string;
  contaId: number;
  precoId: string;
  /** Segundos desde 1970; sem ele a cobrança é imediata. */
  trialEnd?: number;
  sucessoUrl: string;
  cancelUrl: string;
}

export interface AssinaturaNaStripe {
  id: string;
  status: string;
  /** Segundos desde 1970. */
  criadaEm?: number;
  /** Marcada para acabar no fim do período (`cancel_at_period_end`). */
  cancelaNoFimDoPeriodo?: boolean;
  /** Data marcada para acabar (`cancel_at`), em segundos. */
  cancelaEm?: number | null;
  /** Fim do período pago atual, em segundos. */
  fimDoPeriodo?: number | null;
}

/**
 * Tudo que o Fluxo pede à Stripe, em um lugar só: os testes trocam esta classe por um falso e
 * nenhum teste chama a rede. Qualquer falha vira exceção.
 */
export abstract class StripeGateway {
  abstract criarCliente(novo: NovoCliente, chaveDeIdempotencia: string): Promise<string>;
  abstract assinaturasDoCliente(clienteId: string): Promise<AssinaturaNaStripe[]>;
  abstract sessoesAbertas(clienteId: string): Promise<string[]>;
  abstract expirarSessao(sessaoId: string): Promise<void>;
  abstract criarCheckout(novo: NovoCheckout): Promise<string>;
  abstract criarPortal(clienteId: string, retornoUrl: string): Promise<string>;
}

/** A versão da API da Stripe que o código entende; fixada para uma atualização do SDK não mudar as respostas. */
export const STRIPE_API_VERSION = '2026-12-16.endive';

@Injectable()
export class StripeGatewayReal extends StripeGateway {
  private cliente: Stripe | null = null;
  private chave = '';

  /** O SDK, criado só quando há chave (na primeira chamada). Os testes da classe trocam este método. */
  protected criarSdk(chaveSecreta: string): Stripe {
    return new Stripe(chaveSecreta, { apiVersion: STRIPE_API_VERSION, maxNetworkRetries: 1, timeout: 15_000 });
  }

  private stripe(): Stripe {
    const config = lerConfigStripe();
    if (!config) throw new Error('Stripe sem configuração');
    if (!this.cliente || this.chave !== config.chaveSecreta) {
      this.cliente = this.criarSdk(config.chaveSecreta);
      this.chave = config.chaveSecreta;
    }
    return this.cliente;
  }

  async criarCliente({ nome, email, contaId }: NovoCliente, chaveDeIdempotencia: string): Promise<string> {
    const cliente = await this.stripe().customers.create(
      { name: nome, email, metadata: { contaId: String(contaId) } },
      { idempotencyKey: chaveDeIdempotencia },
    );
    return cliente.id;
  }

  async assinaturasDoCliente(clienteId: string): Promise<AssinaturaNaStripe[]> {
    const lista = await this.stripe().subscriptions.list({ customer: clienteId, status: 'all', limit: 100 });
    return lista.data.map((assinatura) => ({
      id: assinatura.id,
      status: assinatura.status,
      criadaEm: assinatura.created,
      cancelaNoFimDoPeriodo: assinatura.cancel_at_period_end,
      cancelaEm: assinatura.cancel_at,
      // Desde a versão basil o fim do período mora nos itens; com vários, vale o que acaba primeiro.
      fimDoPeriodo: assinatura.items.data.length ? Math.min(...assinatura.items.data.map((item) => item.current_period_end)) : null,
    }));
  }

  async sessoesAbertas(clienteId: string): Promise<string[]> {
    const lista = await this.stripe().checkout.sessions.list({ customer: clienteId, status: 'open', limit: 100 });
    return lista.data.map(({ id }) => id);
  }

  async expirarSessao(sessaoId: string): Promise<void> {
    await this.stripe().checkout.sessions.expire(sessaoId);
  }

  async criarCheckout(novo: NovoCheckout): Promise<string> {
    const sessao = await this.stripe().checkout.sessions.create({
      mode: 'subscription',
      customer: novo.clienteId,
      client_reference_id: String(novo.contaId),
      allowed_payment_method_types: ['card'],
      line_items: [{ price: novo.precoId, quantity: 1 }],
      ...(novo.trialEnd === undefined ? {} : { subscription_data: { trial_end: novo.trialEnd } }),
      success_url: novo.sucessoUrl,
      cancel_url: novo.cancelUrl,
    });
    if (!sessao.url) throw new Error('A Stripe não devolveu a URL do checkout');
    return sessao.url;
  }

  async criarPortal(clienteId: string, retornoUrl: string): Promise<string> {
    const sessao = await this.stripe().billingPortal.sessions.create({ customer: clienteId, return_url: retornoUrl });
    return sessao.url;
  }
}
