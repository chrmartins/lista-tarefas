import { HttpException, HttpStatus, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PAYMENT_REQUIRED_MESSAGE } from '@lista-tarefas/contracts';
import type { SessaoAtiva } from '../auth/auth.service.js';
import { LIVRE_NO_MODO_LEITURA } from './livre-no-modo-leitura.js';
import { podeEscrever } from './situacao.js';

const LEITURAS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Guard global do modo leitura: o único lugar que barra escritas. Vem depois do `SessaoGuard`,
 * que deixa a sessão no pedido; rota pública não tem sessão e passa.
 */
@Injectable()
export class ModoLeituraGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { sessao?: SessaoAtiva }>();
    if (LEITURAS.has(request.method) || !request.sessao || podeEscrever(request.sessao.conta.situacao)) return true;
    if (this.reflector.getAllAndOverride<boolean>(LIVRE_NO_MODO_LEITURA, [context.getHandler(), context.getClass()])) return true;
    throw new HttpException(
      { statusCode: HttpStatus.PAYMENT_REQUIRED, message: PAYMENT_REQUIRED_MESSAGE, error: 'Payment Required' },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
