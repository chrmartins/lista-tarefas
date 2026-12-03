import { fireEvent, render as testingRender, screen, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Providers } from './app/providers';

// Cada render recebe caches e filtro novos, como uma aplicação recém-aberta.
export function render(ui: ReactElement, options?: RenderOptions) {
  return testingRender(ui, { wrapper: Providers, ...options });
}

/**
 * Preparo para testes que contam ou sequenciam as chamadas de `fetch` da lista do dia:
 * a consulta da semana feita pela faixa de dias (from ≠ to) é respondida à parte, sem passar pelo mock.
 */
export function withoutWeekStrip(fetchMock: (url: string, init?: RequestInit) => Promise<Response>) {
  return (url: string, init?: RequestInit) => {
    const params = new URL(url, 'http://localhost').searchParams;
    const from = params.get('from');
    if (init?.method === undefined && from && from !== params.get('to')) return Promise.resolve(Response.json([]));
    return fetchMock(url, init);
  };
}

/** Muda o dia aberto pelo campo "Data planejada", que abre o dia escolhido. */
export function mudarDia(offset: number) {
  const campo = screen.getByLabelText('Data planejada') as HTMLInputElement;
  const [ano, mes, dia] = campo.value.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia + offset);
  const valor = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  fireEvent.change(campo, { target: { value: valor } });
}
