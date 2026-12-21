import { ConflictException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import {
  ALREADY_SUBSCRIBED_MESSAGE, NO_SUBSCRIPTION_MESSAGE, SUBSCRIPTION_UNAVAILABLE_MESSAGE,
  type UrlDeAssinatura,
} from '@lista-tarefas/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { lerConfigStripe, type ConfigStripe } from './config.js';
import { situacaoDe } from './situacao.js';
import { StripeGateway } from './stripe.gateway.js';

const HORA = 60 * 60 * 1000;
/** A Stripe só aceita `trial_end` com pelo menos 48 h pela frente; 5 min de folga cobrem a demora do pedido. */
const TRIAL_MINIMO_MS = 48 * HORA + 5 * 60_000;
/** Status que dão acesso: quem já tem uma dessas não assina outra vez. */
const COM_ACESSO = new Set(['active', 'trialing', 'past_due']);
/** O checkout espera a Stripe dentro da transação (e da trava da conta): folga acima do tempo dela. */
const TRANSACTION_TIMEOUT_MS = 60_000;

@Injectable()
export class AssinaturaService {
  private readonly logger = new Logger(AssinaturaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeGateway,
  ) {}

  /** Cria a sessão do Checkout. Duas abas não criam dois clientes nem deixam duas sessões abertas. */
  async checkout(contaId: number): Promise<UrlDeAssinatura> {
    const config = this.config();
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          // Trava a linha da conta até o fim da transação: o segundo pedido espera o primeiro terminar.
          await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${contaId} FOR UPDATE`;
          const user = await tx.user.findUniqueOrThrow({ where: { id: contaId } });
          if (this.dandoAcesso(user)) throw new ConflictException(ALREADY_SUBSCRIBED_MESSAGE);

          let clienteId = user.stripeCustomerId;
          if (!clienteId) {
            clienteId = await this.stripe.criarCliente(
              { nome: user.nome, email: user.email, contaId },
              `fluxo-cliente-${contaId}`,
            );
            await tx.user.update({ where: { id: contaId }, data: { stripeCustomerId: clienteId } });
          }

          // O webhook pode não ter chegado: a Stripe é a palavra final sobre quem já assina.
          const assinaturas = await this.stripe.assinaturasDoCliente(clienteId);
          if (assinaturas.some(({ status }) => COM_ACESSO.has(status))) throw new ConflictException(ALREADY_SUBSCRIBED_MESSAGE);

          for (const sessaoId of await this.stripe.sessoesAbertas(clienteId)) await this.stripe.expirarSessao(sessaoId);

          const url = await this.stripe.criarCheckout({
            clienteId,
            contaId,
            precoId: config.precoId,
            trialEnd: trialEnd(user.gratisAte, Date.now()),
            sucessoUrl: `${config.appUrl}/assinatura?retorno=ok`,
            cancelUrl: `${config.appUrl}/assinatura?retorno=cancelado`,
          });
          return { url };
        },
        { timeout: TRANSACTION_TIMEOUT_MS },
      );
    } catch (error) {
      throw this.traduzir(error);
    }
  }

  async portal(contaId: number): Promise<UrlDeAssinatura> {
    const config = this.config();
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: contaId } });
    if (!user.stripeCustomerId) throw new ConflictException(NO_SUBSCRIPTION_MESSAGE);
    try {
      return { url: await this.stripe.criarPortal(user.stripeCustomerId, `${config.appUrl}/tarefas`) };
    } catch (error) {
      throw this.traduzir(error);
    }
  }

  private config(): ConfigStripe {
    const config = lerConfigStripe();
    if (!config) throw new ServiceUnavailableException(SUBSCRIPTION_UNAVAILABLE_MESSAGE);
    return config;
  }

  private dandoAcesso(user: Parameters<typeof situacaoDe>[0]): boolean {
    const situacao = situacaoDe(user, new Date());
    return situacao === 'ativa' || situacao === 'pendente' || situacao === 'cancelando';
  }

  /** Erro nosso (409) segue como está; falha da Stripe ou da rede vira 503, com o motivo só no log. */
  private traduzir(error: unknown): Error {
    if (error instanceof ConflictException) return error;
    this.logger.error(`Falha ao falar com a Stripe: ${error instanceof Error ? error.message : String(error)}`);
    return new ServiceUnavailableException(SUBSCRIPTION_UNAVAILABLE_MESSAGE);
  }
}

/**
 * O fim do período grátis vira o `trial_end`, para a pessoa não perder os dias que faltam. Com menos
 * de 48 h a Stripe recusa: vai para 48 h e 5 min à frente. Grátis vencido: sem teste, cobrança imediata.
 */
export function trialEnd(gratisAte: Date, agora: number): number | undefined {
  if (gratisAte.getTime() <= agora) return undefined;
  return Math.floor(Math.max(gratisAte.getTime(), agora + TRIAL_MINIMO_MS) / 1000);
}
