import type { IncomingMessage } from 'node:http';
import type { CookieOptions, Response } from 'express';
import { SESSION_COOKIE_NAME } from '@lista-tarefas/contracts';

export const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

function options(): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production' };
}

export function definirCookie(response: Response, token: string): void {
  response.cookie(SESSION_COOKIE_NAME, token, { ...options(), maxAge: SESSION_DURATION_MS });
}

export function apagarCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE_NAME, options());
}

/** O token da sessão no cabeçalho `Cookie`, se houver. */
export function lerToken(request: Pick<IncomingMessage, 'headers'>): string | undefined {
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const separator = part.indexOf('=');
    if (part.slice(0, separator).trim() === SESSION_COOKIE_NAME) return part.slice(separator + 1).trim() || undefined;
  }
  return undefined;
}
