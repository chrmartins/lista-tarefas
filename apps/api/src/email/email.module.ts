import { Module } from '@nestjs/common';
import { EmailGateway, EmailGatewayReal } from './email.gateway.js';

@Module({
  providers: [{ provide: EmailGateway, useClass: EmailGatewayReal }],
  exports: [EmailGateway],
})
export class EmailModule {}
