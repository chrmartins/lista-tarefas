import { createParamDecorator, Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { NO_SESSION_MESSAGE } from '@lista-tarefas/contracts';
import { AuthService, type SessaoAtiva } from './auth.service.js';
import { apagarCookie, definirCookie, lerToken } from './cookie.js';
import { ROTA_PUBLICA } from './publica.js';

type RequestComSessao = Request & { sessao?: SessaoAtiva };

/** Guard global: exige sessão válida (menos em `@Publica()`) e a deixa no pedido (`@SessaoAtual()`). */
@Injectable()
export class SessaoGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(ROTA_PUBLICA, [context.getHandler(), context.getClass()])) return true;
    const http = context.switchToHttp();
    const request = http.getRequest<RequestComSessao>();
    const response = http.getResponse<Response>();
    const token = lerToken(request);
    const sessao = token ? await this.auth.sessaoDe(token) : null;
    if (!token || !sessao) {
      apagarCookie(response);
      throw new UnauthorizedException(NO_SESSION_MESSAGE);
    }
    if (sessao.renovada) definirCookie(response, token);
    request.sessao = sessao;
    return true;
  }
}

/** A sessão que o `SessaoGuard` validou; o usuário nunca vem do cliente. */
export const SessaoAtual = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<RequestComSessao>().sessao,
);
