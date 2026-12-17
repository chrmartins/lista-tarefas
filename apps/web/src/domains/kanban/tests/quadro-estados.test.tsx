import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';

const padrao = {
  lanes: [
    { id: 1, name: 'A fazer', cards: [{ id: 1, title: 'Primeiro', createdAt: '2026-01-01T00:00:00.000Z' }, { id: 2, title: 'Segundo', createdAt: '2026-01-01T00:00:00.000Z' }] },
    { id: 2, name: 'Fazendo', cards: [{ id: 3, title: 'Terceiro', createdAt: '2026-01-01T00:00:00.000Z' }] },
    { id: 3, name: 'Feito', cards: [] },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it('CA-1: mostra as raias na ordem, cada uma como região com a quantidade e os cartões na ordem', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(padrao))));
  render(<KanbanBoard boardId={1} />);
  const regioes = await screen.findAllByRole('region');
  expect(regioes.map((regiao) => regiao.getAttribute('aria-labelledby') && document.getElementById(regiao.getAttribute('aria-labelledby')!)?.textContent))
    .toEqual(['A fazer', 'Fazendo', 'Feito']);
  const aFazer = screen.getByRole('region', { name: 'A fazer' });
  expect(within(aFazer).getAllByRole('listitem').map((item) => item.querySelector('.kanban-card-title')?.textContent)).toEqual(['Primeiro', 'Segundo']);
  expect(aFazer).toHaveAccessibleDescription('2 cartões');
  expect(screen.getByRole('region', { name: 'Fazendo' })).toHaveAccessibleDescription('1 cartão');
  expect(within(screen.getByRole('region', { name: 'Fazendo' })).getAllByRole('listitem').map((item) => item.querySelector('.kanban-card-title')?.textContent)).toEqual(['Terceiro']);
});

it('CA-2: com a resposta pendente mostra o carregando e nenhuma raia', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
  render(<KanbanBoard boardId={1} />);
  expect(screen.getByRole('status')).toBeInTheDocument();
  expect(screen.queryAllByRole('region')).toHaveLength(0);
});

it('CA-3: erro ao carregar mostra o alerta e "Tentar de novo" traz o quadro e tira o erro', async () => {
  let cargas = 0;
  const fetchMock = vi.fn((url: string) => {
    if (url === '/api/kanban/boards') return Promise.resolve(Response.json([]));
    cargas += 1;
    return Promise.resolve(cargas === 1 ? new Response('{}', { status: 500 }) : Response.json(padrao));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<KanbanBoard boardId={1} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o quadro.');
  expect(screen.queryAllByRole('region')).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(await screen.findByRole('region', { name: 'A fazer' })).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('CA-4: raia sem cartões mostra "Nenhum cartão" e a contagem 0', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(padrao))));
  render(<KanbanBoard boardId={1} />);
  const feito = await screen.findByRole('region', { name: 'Feito' });
  expect(within(feito).getByText('Nenhum cartão')).toBeInTheDocument();
  expect(within(feito).queryAllByRole('listitem')).toHaveLength(0);
  expect(feito).toHaveAccessibleDescription('0 cartões');
  expect(within(screen.getByRole('region', { name: 'A fazer' })).queryByText('Nenhum cartão')).not.toBeInTheDocument();
});

it('CA-11: as raias são regiões nomeadas, os cartões são itens de lista e a contagem está na descrição', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(padrao))));
  render(<KanbanBoard boardId={1} />);
  const aFazer = await screen.findByRole('region', { name: 'A fazer' });
  expect(within(aFazer).getByRole('list')).toBeInTheDocument();
  expect(within(aFazer).getAllByRole('listitem')).toHaveLength(2);
  expect(aFazer).toHaveAccessibleDescription(/2/);
  expect(screen.getAllByRole('list')).toHaveLength(2);
});

it('CA-14: carregando mostra três blocos com a forma de raia, nenhuma linha de esqueleto da lista e o texto para leitor de tela', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
  const { container } = render(<KanbanBoard boardId={1} />);
  expect(container.querySelectorAll('[data-slot="lane-skeleton"]')).toHaveLength(3);
  expect(container.querySelectorAll('.skeleton-row')).toHaveLength(0);
  expect(screen.getByRole('status')).toHaveTextContent('Carregando o quadro…');
});
