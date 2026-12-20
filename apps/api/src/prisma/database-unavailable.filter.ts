import { ArgumentsHost, BadRequestException, Catch, ServiceUnavailableException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { hidesParserMessage, INVALID_BODY_MESSAGE } from '../auth/corpo-invalido.js';

export const DATABASE_UNAVAILABLE_MESSAGE = 'Banco de dados indisponível';

const CONNECTION_CODES = new Set([
  'P1001', 'P1002', 'P1017', 'P2024',
  'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'EPIPE',
  '57P01', '57P02', '57P03', '08000', '08001', '08003', '08006',
]);
const CONNECTION_KINDS = new Set(['DatabaseNotReachable', 'ConnectionClosed', 'TooManyConnections', 'SocketTimeout']);

/** Diz se o erro (ou alguma causa dele) é falha de conexão com o banco. */
export function isDatabaseConnectionError(error: unknown, depth = 0): boolean {
  if (typeof error !== 'object' || error === null || depth > 5) return false;
  const { code, kind, name, cause, errors } = error as Record<string, unknown>;
  if (name === 'PrismaClientInitializationError') return true;
  if (typeof code === 'string' && CONNECTION_CODES.has(code)) return true;
  if (typeof kind === 'string' && CONNECTION_KINDS.has(kind)) return true;
  if (Array.isArray(errors) && errors.some((item) => isDatabaseConnectionError(item, depth + 1))) return true;
  const message = (error as { message?: unknown }).message;
  if (typeof message === 'string' && /Connection terminated|timeout exceeded when trying to connect/i.test(message)) return true;
  return isDatabaseConnectionError(cause, depth + 1);
}

/** Converte falha de conexão com o banco em 503; o resto segue o tratamento padrão. */
@Catch()
export class DatabaseUnavailableFilter extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost): void {
    if (isDatabaseConnectionError(exception)) {
      super.catch(new ServiceUnavailableException(DATABASE_UNAVAILABLE_MESSAGE), host);
      return;
    }
    if (hidesParserMessage(exception, host)) {
      super.catch(new BadRequestException(INVALID_BODY_MESSAGE), host);
      return;
    }
    super.catch(exception, host);
  }
}
