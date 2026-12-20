import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { Limitador } from './limitador.js';
import { SessaoGuard } from './sessao.guard.js';

@Module({
  controllers: [AuthController],
  // `useExisting`: os testes substituem o `SessaoGuard` e o guard global vai junto.
  providers: [AuthService, Limitador, SessaoGuard, { provide: APP_GUARD, useExisting: SessaoGuard }],
})
export class AuthModule {}
