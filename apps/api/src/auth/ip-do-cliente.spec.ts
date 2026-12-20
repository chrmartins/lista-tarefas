import type { IncomingMessage } from 'node:http';
import { ipDoCliente } from './ip-do-cliente.js';

const pedido = (forwarded?: string | string[]) => ({
  headers: forwarded === undefined ? {} : { 'x-forwarded-for': forwarded },
  socket: { remoteAddress: '10.0.0.9' },
}) as unknown as IncomingMessage;

describe('ipDoCliente', () => {
  it('CA-12: vale só o último valor do X-Forwarded-For, o que a borda acrescentou', () => {
    expect(ipDoCliente(pedido('203.0.113.7'))).toBe('203.0.113.7');
    expect(ipDoCliente(pedido('1.1.1.1, 2.2.2.2 ,  203.0.113.7 '))).toBe('203.0.113.7');
    expect(ipDoCliente(pedido(['1.1.1.1', '2.2.2.2, 203.0.113.7']))).toBe('203.0.113.7');
  });

  it('CA-12: sem o cabeçalho (ou com o último valor vazio), vale o IP do socket', () => {
    expect(ipDoCliente(pedido())).toBe('10.0.0.9');
    expect(ipDoCliente(pedido(''))).toBe('10.0.0.9');
    expect(ipDoCliente(pedido('1.1.1.1, '))).toBe('10.0.0.9');
  });
});
