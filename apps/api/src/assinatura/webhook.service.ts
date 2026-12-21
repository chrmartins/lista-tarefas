import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { SUBSCRIPTION_UNAVAILABLE_MESSAGE } from '@lista-tarefas/contracts';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service.js';
import { lerConfigStripe } from './config.js';
import { StripeGateway, type AssinaturaNaStripe } from './stripe.gateway.js';

/** O webhook espera a Stripe dentro da transação (e da trava da conta): folga acima do tempo dela. */
const TRANSACTION_TIMEOUT_MS = 60_000;
const COM_ACESSO = new Set(['active', 'trialing', 'past_due']);
const TRATADOS = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
]);

interface ObjetoDoEvento {
  customer?: string | { id: string } | null;
  client_reference_id?: string | null;
}

/** O cliente do objeto do evento: um id, ou o objeto expandido. */
function clienteDo({ customer }: ObjetoDoEvento): string | null {
  if (!customer) return null;
  return typeof customer === 'string' ? customer : customer.id;
}

/**
 * A assinatura que vale: entre as que dão acesso, a mais recente; sem nenhuma, a mais recente de todas.
 * Assim o `deleted` de uma assinatura antiga, chegando depois da nova, não a derruba.
 */
export function assinaturaAtual(assinaturas: AssinaturaNaStripe[]): AssinaturaNaStripe | null {
  const maisRecente = (lista: AssinaturaNaStripe[]) =>
    lista.reduce<AssinaturaNaStripe | null>((melhor, atual) => (!melhor || (atual.criadaEm ?? 0) > (melhor.criadaEm ?? 0) ? atual : melhor), null);
  return maisRecente(assinaturas.filter(({ status }) => COM_ACESSO.has(status))) ?? maisRecente(assinaturas);
}

/** O estado que vai para o banco: id, status, cancelamento e data sempre gravados juntos. */
export function estadoDa(assinatura: AssinaturaNaStripe) {
  const cancelada = Boolean(assinatura.cancelaNoFimDoPeriodo) || assinatura.cancelaEm != null;
  // Com `cancel_at` marcado o acesso vai até ele; senão, até o fim do período.
  const ate = assinatura.cancelaEm ?? assinatura.fimDoPeriodo ?? null;
  return {
    assinaturaId: assinatura.id,
    assinaturaStatus: assinatura.status,
    assinaturaCancelada: cancelada,
    assinaturaAte: ate === null ? null : new Date(ate * 1000),
  };
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeGateway,
  ) {}

  async processar(corpo: Buffer | undefined, assinatura: string | undefined): Promise<void> {
    const config = lerConfigStripe();
    if (!config) throw new ServiceUnavailableException(SUBSCRIPTION_UNAVAILABLE_MESSAGE);
    if (!corpo || !assinatura) throw new BadRequestException('Assinatura ausente');
    let evento: Stripe.Event;
    try {
      evento = Stripe.webhooks.constructEvent(corpo, assinatura, config.segredoDoWebhook);
    } catch {
      throw new BadRequestException('Assinatura inválida');
    }

    if (!TRATADOS.has(evento.type)) {
      this.logger.log(`Evento ${evento.id} (${evento.type}) ignorado: tipo não tratado`);
      return;
    }
    const objeto = evento.data.object as ObjetoDoEvento;
    const clienteId = clienteDo(objeto);
    const conta = await this.conta(evento.type, clienteId, objeto.client_reference_id);
    if (!conta) {
      this.logger.warn(`Evento ${evento.id} (${evento.type}) ignorado: cliente ${clienteId ?? '?'} desconhecido`);
      return;
    }

    await this.prisma.$transaction(
      async (tx) => {
        // Trava a linha da conta: eventos da mesma conta (o mesmo repetido, ou outros) entram um por vez.
        await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${conta.id} FOR UPDATE`;
        if (await tx.stripeEvent.findUnique({ where: { id: evento.id } })) return;
        const user = await tx.user.findUniqueOrThrow({ where: { id: conta.id } });
        const cliente = user.stripeCustomerId ?? clienteId;
        const atual = cliente ? assinaturaAtual(await this.stripe.assinaturasDoCliente(cliente)) : null;
        await tx.user.update({
          where: { id: conta.id },
          data: { ...(user.stripeCustomerId || !cliente ? {} : { stripeCustomerId: cliente }), ...(atual ? estadoDa(atual) : {}) },
        });
        // Só depois de gravar: se algo acima falhar, a transação desfaz e a reentrega grava.
        await tx.stripeEvent.create({ data: { id: evento.id, tipo: evento.type } });
      },
      { timeout: TRANSACTION_TIMEOUT_MS },
    );
  }

  /** A conta do evento: pelo cliente gravado; o checkout de conta sem cliente, pelo `client_reference_id`. */
  private async conta(tipo: string, clienteId: string | null, referencia: string | null | undefined) {
    if (clienteId) {
      const user = await this.prisma.user.findUnique({ where: { stripeCustomerId: clienteId }, select: { id: true } });
      if (user) return user;
    }
    if (tipo === 'checkout.session.completed' && clienteId && referencia && /^\d+$/.test(referencia)) {
      return this.prisma.user.findUnique({ where: { id: Number(referencia) }, select: { id: true } });
    }
    return null;
  }
}
