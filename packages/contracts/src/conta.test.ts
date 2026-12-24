import { describe, expect, it } from 'vitest';
import { cadastroSchema, entrarSchema, esqueciSenhaSchema, redefinirSenhaSchema } from './conta.js';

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

describe('esquemas de recuperação de senha', () => {
  const link = 'Este link não vale mais. Peça um novo.';

  it('CA-10: o e-mail é normalizado e validado como no cadastro', () => {
    expect(esqueciSenhaSchema.parse({ email: '  ANA@Exemplo.COM ' })).toEqual({ email: 'ana@exemplo.com' });
    expect(esqueciSenhaSchema.safeParse({ email: 'ana@' }).error?.issues[0]?.message).toBe('E-mail inválido');
    expect(esqueciSenhaSchema.safeParse({}).error?.issues[0]?.message).toBe('E-mail inválido');
    expect(esqueciSenhaSchema.safeParse({ email: emailDe(255) }).success).toBe(false);
    expect(esqueciSenhaSchema.safeParse({ email: emailDe(254) }).success).toBe(true);
  });

  it('CA-10: a senha segue o mínimo e o máximo do cadastro, e o token vazio ou grande demais é recusado', () => {
    const ok = { token: 'abc', senha: 'a'.repeat(8) };
    expect(redefinirSenhaSchema.safeParse(ok).success).toBe(true);
    expect(redefinirSenhaSchema.safeParse({ ...ok, senha: 'a'.repeat(128) }).success).toBe(true);
    const mensagem = (body: unknown) => redefinirSenhaSchema.safeParse(body).error?.issues[0]?.message;
    expect(mensagem({ ...ok, senha: 'a'.repeat(7) })).toBe('A senha precisa ter pelo menos 8 caracteres');
    expect(mensagem({ ...ok, senha: 'a'.repeat(129) })).toBe('A senha pode ter no máximo 128 caracteres');
    expect(mensagem({ ...ok, token: '' })).toBe(link);
    expect(mensagem({ ...ok, token: 'a'.repeat(201) })).toBe(link);
    expect(mensagem({ senha: ok.senha })).toBe(link);
    expect(mensagem(null)).toBe(link);
    expect(redefinirSenhaSchema.safeParse({ ...ok, token: 'a'.repeat(200) }).success).toBe(true);
  });
});
