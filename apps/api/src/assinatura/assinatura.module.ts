import { Module } from '@nestjs/common';
import { AssinaturaController } from './assinatura.controller.js';
import { WebhookController } from './webhook.controller.js';
import { WebhookService } from './webhook.service.js';
import { AssinaturaService } from './assinatura.service.js';
import { StripeGateway, StripeGatewayReal } from './stripe.gateway.js';

@Module({
  controllers: [AssinaturaController, WebhookController],
  providers: [AssinaturaService, WebhookService, { provide: StripeGateway, useClass: StripeGatewayReal }],
  exports: [StripeGateway],
})
export class AssinaturaModule {}
