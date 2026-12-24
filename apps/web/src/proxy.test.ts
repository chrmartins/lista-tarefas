// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, proxy } from './proxy';

const pedido = (caminho: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${caminho}`, cookie ? { headers: { cookie } } : undefined);

/** Para onde redirecionou (caminho e consulta), ou `null` se deixou passar. */
function destino(caminho: string, cookie?: string) {
  const location = proxy(pedido(caminho, cookie)).headers.get('location');
  if (!location) return null;
  const url = new URL(location);
  return `${url.pathname}${url.search}`;
}

describe('proxy', () => {
  it.each(['/', '/tarefas', '/mural', '/kanban', '/kanban/7'])('CA-1: sem cookie, %s vai para /entrar lembrando a página', (caminho) => {
    expect(destino(caminho)).toBe(`/entrar?volta=${encodeURIComponent(caminho)}`);
  });

  it('CA-1: a consulta da página pedida vai junto, e outro cookie não conta', () => {
    expect(destino('/tarefas?dia=1', 'tema=escuro')).toBe('/entrar?volta=%2Ftarefas%3Fdia%3D1');
  });

  it('CA-1: sem cookie, as telas de conta abrem', () => {
    expect(destino('/entrar')).toBeNull();
    expect(destino('/cadastro')).toBeNull();
    expect(destino('/esqueci-senha')).toBeNull();
    expect(destino('/redefinir-senha?token=abc')).toBeNull();
  });

  it('CA-6: com cookie, /esqueci-senha e /redefinir-senha vão para /tarefas', () => {
    expect(destino('/esqueci-senha', 'fluxo_sessao=abc')).toBe('/tarefas');
    expect(destino('/redefinir-senha', 'fluxo_sessao=abc')).toBe('/tarefas');
  });

  it('CA-4: com cookie, /entrar e /cadastro vão para /tarefas e o app abre', () => {
    expect(destino('/entrar?volta=%2Fmural', 'fluxo_sessao=abc')).toBe('/tarefas');
    expect(destino('/cadastro', 'fluxo_sessao=abc')).toBe('/tarefas');
    expect(destino('/mural', 'fluxo_sessao=abc')).toBeNull();
  });

  it('CA-7: com cookie, /redefinir-senha com token vai para /tarefas; sem cookie abre', () => {
    expect(destino('/redefinir-senha?token=abc', 'fluxo_sessao=abc')).toBe('/tarefas');
    expect(destino('/redefinir-senha?token=abc')).toBeNull();
  });

  it('CA-1: a API e os estáticos ficam fora do matcher', () => {
    const matcher = new RegExp(`^${config.matcher[0]}$`);
    for (const fora of ['/api/todos', '/api/auth/eu', '/_next/static/x.js', '/icon.svg']) expect(matcher.test(fora)).toBe(false);
    for (const dentro of ['/', '/tarefas', '/kanban/7', '/entrar']) expect(matcher.test(dentro)).toBe(true);
  });
});
