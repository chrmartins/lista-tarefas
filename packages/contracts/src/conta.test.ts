import { describe, expect, it } from 'vitest';
import { cadastroSchema, entrarSchema } from './conta.js';

const base = { nome: 'Ana', email: 'ana@exemplo.com', senha: 'segredo-123' };
const emailDe = (tamanho: number) => {
  const dominio = ['b'.repeat(63), 'c'.repeat(63), 'd'.repeat(63), 'com'].join('.');
  return `${'a'.repeat(tamanho - dominio.length - 1)}@${dominio}`;
};
const firstMessage = (body: unknown) => cadastroSchema.safeParse(body).error?.issues[0]?.message;

describe('esquemas de conta', () => {
  it('normaliza nome e e-mail', () => {
    expect(cadastroSchema.parse({ ...base, nome: '  Ana  ', email: '  ANA@Exemplo.COM ' })).toEqual(base);
    expect(entrarSchema.parse({ email: ' Ana@EXEMPLO.com ', senha: 'x' })).toEqual({ email: base.email, senha: 'x' });
  });

  it('aceita os limites exatos e recusa um além, com a mensagem do campo', () => {
    for (const body of [
      { nome: 'a' }, { nome: 'a'.repeat(60) }, { senha: 'a'.repeat(8) }, { senha: 'a'.repeat(128) }, { email: emailDe(254) },
    ]) {
      expect(cadastroSchema.safeParse({ ...base, ...body }).success, JSON.stringify(body)).toBe(true);
    }
    expect(firstMessage({ ...base, nome: '   ' })).toBe('Informe seu nome');
    expect(firstMessage({ ...base, nome: 'a'.repeat(61) })).toBe('O nome pode ter no máximo 60 caracteres');
    expect(firstMessage({ ...base, email: emailDe(255) })).toBe('E-mail inválido');
    expect(firstMessage({ ...base, email: 'ana@' })).toBe('E-mail inválido');
    expect(firstMessage({ ...base, senha: 'a'.repeat(7) })).toBe('A senha precisa ter pelo menos 8 caracteres');
    expect(firstMessage({ ...base, senha: 'a'.repeat(129) })).toBe('A senha pode ter no máximo 128 caracteres');
  });

  it('a primeira mensagem segue a ordem nome, e-mail, senha', () => {
    expect(firstMessage({})).toBe('Informe seu nome');
    expect(firstMessage({ nome: 'Ana' })).toBe('E-mail inválido');
    expect(firstMessage({ nome: 'Ana', email: base.email })).toBe('A senha precisa ter pelo menos 8 caracteres');
    expect(firstMessage(null)).toBe('Informe seu nome');
  });
});
