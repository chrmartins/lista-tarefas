import { lerConfigEmail, REMETENTE_PADRAO } from './config.js';

describe('lerConfigEmail', () => {
  it.each([
    ['a@b.com', 'a@b.com'],
    ['Fluxo <nao-responda@fluxo.app>', 'Fluxo <nao-responda@fluxo.app>'],
    ['  a@b.com  ', 'a@b.com'],
    ['  Fluxo <a@b.com> ', 'Fluxo <a@b.com>'],
  ])('CA-6: EMAIL_FROM %j é aceito como %j', (entrada, esperado) => {
    expect(lerConfigEmail({ RESEND_API_KEY: ' re_chave ', EMAIL_FROM: entrada })).toEqual({ chaveApi: 're_chave', remetente: esperado });
  });

  it.each([['sem-arroba'], ['@b.com'], ['a@'], ['Fluxo <sem-arroba>'], ['a b@c.com'], ['Fluxo a@b.com']])(
    'CA-6: EMAIL_FROM mal formado %j vale como configuração ausente',
    (invalido) => {
      expect(lerConfigEmail({ RESEND_API_KEY: 're_chave', EMAIL_FROM: invalido })).toBeNull();
    },
  );

  it.each([[undefined], [''], ['   ']])('CA-6: EMAIL_FROM ausente ou vazio (%j) usa o remetente padrão', (vazio) => {
    const env: NodeJS.ProcessEnv = { RESEND_API_KEY: 're_chave' };
    if (vazio !== undefined) env.EMAIL_FROM = vazio;
    expect(lerConfigEmail(env)).toEqual({ chaveApi: 're_chave', remetente: REMETENTE_PADRAO });
    expect(REMETENTE_PADRAO).toBe('Fluxo <onboarding@resend.dev>');
  });

  it.each([[undefined], [''], ['   ']])('CA-6: chave ausente ou vazia (%j) vale como configuração ausente', (vazia) => {
    const env: NodeJS.ProcessEnv = { EMAIL_FROM: 'a@b.com' };
    if (vazia !== undefined) env.RESEND_API_KEY = vazia;
    expect(lerConfigEmail(env)).toBeNull();
  });
});
