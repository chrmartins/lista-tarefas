import { Injectable, UnsupportedMediaTypeException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export const ONLY_JSON_MESSAGE = 'Envie o pedido como application/json';

/**
 * Contra o login CSRF: entrar e cadastrar não dependem do cookie, então o `SameSite` não os
 * protege. Um formulário de outro site não consegue mandar `application/json`, e um `fetch`
 * de outro site com esse tipo para no preflight (a api não libera CORS).
 */
@Injectable()
export class SoJsonGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { headers } = context.switchToHttp().getRequest<Request>();
    const type = headers['content-type']?.split(';')[0]?.trim().toLowerCase();
    if (type !== 'application/json') throw new UnsupportedMediaTypeException(ONLY_JSON_MESSAGE);
    return true;
  }
}
