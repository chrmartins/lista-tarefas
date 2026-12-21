import { Controller, Headers, HttpCode, Post, Req, type RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { Publica } from '../auth/publica.js';
import { LivreNoModoLeitura } from './livre-no-modo-leitura.js';
import { WebhookService } from './webhook.service.js';

/**
 * A Stripe chama sem sessão: quem autentica é a assinatura do corpo. Fica fora do guard de sessão
 * e do do modo leitura (grava a situação da conta, qualquer que seja ela).
 */
@Controller('stripe')
@Publica()
@LivreNoModoLeitura()
export class WebhookController {
  constructor(private readonly webhook: WebhookService) {}

  @Post('webhook')
  @HttpCode(200)
  async receber(
    @Req() request: RawBodyRequest<Request>,
    @Headers('stripe-signature') assinatura: string | undefined,
  ): Promise<{ recebido: true }> {
    await this.webhook.processar(request.rawBody, assinatura);
    return { recebido: true };
  }
}
