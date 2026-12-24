import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useMediaQuery } from './use-media-query';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** `matchMedia` falso: a consulta vale `inicial` e `mudar` dispara o evento `change`. */
function midiaFalsa(inicial: boolean) {
  const ouvintes = new Set<() => void>();
  const lista = { matches: inicial, addEventListener: (_: string, f: () => void) => ouvintes.add(f), removeEventListener: (_: string, f: () => void) => ouvintes.delete(f) };
  const consultas: string[] = [];
  vi.stubGlobal('matchMedia', (query: string) => {
    consultas.push(query);
    return lista;
  });
  return {
    consultas,
    ouvintes,
    mudar: (valor: boolean) => {
      lista.matches = valor;
      for (const f of ouvintes) f();
    },
  };
}

it('segue a consulta pedida e acompanha a mudança', () => {
  const midia = midiaFalsa(true);
  const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 768px)'));
  expect(result.current).toBe(true);
  expect(midia.consultas).toContain('(min-width: 768px)');
  act(() => midia.mudar(false));
  expect(result.current).toBe(false);
  unmount();
  expect(midia.ouvintes.size).toBe(0);
});

it('sem matchMedia vale falso', () => {
  vi.stubGlobal('matchMedia', undefined);
  const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
  expect(result.current).toBe(false);
});

// Se o primeiro desenho dissesse falso, o recado apareceria um instante sem arrasto (e o teste do mural falhava às vezes).
it('já vale no primeiro desenho', () => {
  midiaFalsa(true);
  const valores: boolean[] = [];
  renderHook(() => valores.push(useMediaQuery('(min-width: 768px)')));
  expect(valores[0]).toBe(true);
});
