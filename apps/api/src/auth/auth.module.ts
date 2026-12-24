import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { EmailModule } from '../email/email.module.js';
import { ModoLeituraGuard } from '../assinatura/modo-leitura.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { Limitador } from './limitador.js';
import { SessaoGuard } from './sessao.guard.js';

@Module({
  imports: [EmailModule],
  controllers: [AuthController],
  // `useExisting`: os testes substituem o `SessaoGuard` e o guard global vai junto.
  // Os guards globais rodam nesta ordem: o do modo leitura lê a sessão que o `SessaoGuard` deixou no pedido.
  providers: [
    AuthService, Limitador, SessaoGuard,
    { provide: APP_GUARD, useExisting: SessaoGuard },
    { provide: APP_GUARD, useClass: ModoLeituraGuard },
  ],
})
export class AuthModule {}
