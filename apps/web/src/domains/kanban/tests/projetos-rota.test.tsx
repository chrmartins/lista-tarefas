import { screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { QuadroDoProjeto } from '..';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('CA-8: um id que não é número mostra "Projeto não encontrado" com o link ao primeiro projeto, sem chamar o quadro', async () => {
  const fetchMock = vi.fn((url: string) => Promise.resolve(url === '/api/kanban/boards'
    ? Response.json([{ id: 4, name: 'Primeiro', laneCount: 3, cardCount: 0 }])
    : new Response('{}', { status: 500 })));
  vi.stubGlobal('fetch', fetchMock);
  render(<QuadroDoProjeto id="abc" />);
  expect(await screen.findByRole('heading', { name: 'Projeto não encontrado' })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('link')).toHaveAttribute('href', '/kanban/4'));
  expect(fetchMock.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/kanban/boards/'))).toEqual([]);
});

it('CA-8: um id numérico abre o quadro daquele projeto', async () => {
  const fetchMock = vi.fn((url: string) => Promise.resolve(url === '/api/kanban/boards'
    ? Response.json([{ id: 12, name: 'Viagem', laneCount: 1, cardCount: 0 }])
    : Response.json({ lanes: [{ id: 1, name: 'A fazer', cards: [] }] })));
  vi.stubGlobal('fetch', fetchMock);
  render(<QuadroDoProjeto id="12" />);
  expect(await screen.findByRole('region', { name: 'A fazer' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/kanban/boards/12', expect.anything());
});
