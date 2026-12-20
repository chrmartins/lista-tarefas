import { BadRequestException, type ArgumentsHost } from '@nestjs/common';

export const INVALID_BODY_MESSAGE = 'O corpo do pedido não é um JSON válido';

/**
 * A mensagem do parser de JSON cita o trecho recebido, que nas rotas de conta pode ter a
 * senha: nelas a resposta troca essa mensagem por uma fixa.
 */
export function hidesParserMessage(exception: unknown, host: ArgumentsHost): boolean {
  if (!(exception instanceof BadRequestException) || !(exception.cause instanceof SyntaxError)) return false;
  const { url } = host.switchToHttp().getRequest<{ url: string }>();
  return url.toLowerCase().startsWith('/api/auth/');
}
