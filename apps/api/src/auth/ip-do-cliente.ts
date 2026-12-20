import type { IncomingMessage } from 'node:http';

/**
 * O único lugar que lê o IP de quem chamou.
 *
 * Em produção o caminho é navegador → borda do Railway → Next → api. A borda acrescenta o
 * IP do cliente no fim do `X-Forwarded-For` e o rewrite do Next repassa o cabeçalho como
 * recebeu: vale o último valor. O começo vem de quem chama e pode ser forjado.
 * Sem o cabeçalho, vale o IP do socket.
 */
export function ipDoCliente(request: Pick<IncomingMessage, 'headers' | 'socket'>): string {
  const header = request.headers['x-forwarded-for'];
  const last = (Array.isArray(header) ? header.join(',') : header)?.split(',').at(-1)?.trim();
  return last || request.socket.remoteAddress || '';
}
