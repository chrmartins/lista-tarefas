import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { card, mockApi, quadro, raia, titulosDa, writes } from './cartoes-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

type Quadro = ReturnType<typeof quadro>;

/** O quadro do "servidor", que o POST de movimento altera como a API (índice contado sem o cartão). */
function servidor(board: Quadro, extra?: (method: string, url: string, body: Record<string, unknown>) => Promise<Response> | undefined) {
  return mockApi(board, (method, url, body) => {
    const custom = extra?.(method, url, body);
    if (custom) return custom;
    const move = /cards\/(\d+)\/move/.exec(url);
    if (method !== 'POST' || !move) return undefined;
    const id = Number(move[1]);
    const found = board.lanes.flatMap((lane) => lane.cards).find((c) => c.id === id)!;
    for (const lane of board.lanes) lane.cards = lane.cards.filter((c) => c.id !== id);
    board.lanes.find((lane) => lane.id === body.laneId)!.cards.splice(body.position as number, 0, found);
    return Promise.resolve(Response.json({ id, laneId: body.laneId, title: found.title }));
  });
}

const cartaoDe = (titulo: string) => screen.getByText(titulo, { selector: '.kanban-card-title' }).closest('li')!;
const menuDe = (titulo: string) => within(cartaoDe(titulo)).getByRole('button', { name: 'Ações do cartão' });
const item = (nome: string) => screen.getByRole('menuitem', { name: nome });
async function abrirMenu(titulo: string) {
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(menuDe(titulo));
}
const mover = async (titulo: string, nome: string) => {
  await abrirMenu(titulo);
  fireEvent.click(item(nome));
};

it('CA-1: "Mover para Feito" põe o cartão no fim de Feito na hora, muda as contagens e envia laneId e position', async () => {
  const board = quadro();
  board.lanes[2]!.cards.push(card(4, 'Quarto'));
  const api = servidor(board);
  render(<KanbanBoard boardId={1} />);
  await mover('Primeiro', 'Mover para Feito');
  await waitFor(() => expect(titulosDa('Feito')).toEqual(['Quarto', 'Primeiro']));
  expect(titulosDa('A fazer')).toEqual(['Segundo']);
  expect(raia('A fazer')).toHaveAccessibleDescription('1 cartão');
  expect(raia('Feito')).toHaveAccessibleDescription('2 cartões');
  await waitFor(() => expect(writes(api)).toEqual([{ method: 'POST', url: '/api/kanban/cards/1/move', body: { laneId: 3, position: 1 } }]));
});

it('CA-2: "Subir" e "Descer" trocam o cartão com o vizinho e enviam a posição; nas pontas ficam desabilitados', async () => {
  const board = quadro();
  board.lanes[0]!.cards.push(card(5, 'Quinto'));
  const api = servidor(board);
  render(<KanbanBoard boardId={1} />);
  await mover('Segundo', 'Subir');
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Segundo', 'Primeiro', 'Quinto']));
  await waitFor(() => expect(writes(api).at(-1)).toEqual({ method: 'POST', url: '/api/kanban/cards/2/move', body: { laneId: 1, position: 0 } }));
  // Primeiro da raia: Subir desabilitado.
  await abrirMenu('Segundo');
  expect(item('Subir')).toHaveAttribute('aria-disabled', 'true');
  expect(item('Descer')).not.toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(item('Descer'));
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo', 'Quinto']));
  await waitFor(() => expect(writes(api).at(-1)).toEqual({ method: 'POST', url: '/api/kanban/cards/2/move', body: { laneId: 1, position: 1 } }));
  // Último da raia: Descer desabilitado.
  await abrirMenu('Quinto');
  expect(item('Descer')).toHaveAttribute('aria-disabled', 'true');
  expect(item('Subir')).not.toHaveAttribute('aria-disabled', 'true');
});

it('CA-3: o menu não lista a raia atual em "Mover para"', async () => {
  servidor(quadro());
  render(<KanbanBoard boardId={1} />);
  await abrirMenu('Primeiro');
  expect(item('Mover para Fazendo')).toBeInTheDocument();
  expect(item('Mover para Feito')).toBeInTheDocument();
  expect(screen.queryByRole('menuitem', { name: 'Mover para A fazer' })).toBeNull();
});

it('CA-3: com uma raia só, o menu não oferece "Mover para"', async () => {
  servidor({ lanes: [{ id: 1, name: 'Única', cards: [card(1, 'Sozinho')] }] });
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'Única' });
  fireEvent.click(menuDe('Sozinho'));
  expect(item('Subir')).toBeInTheDocument();
  expect(screen.queryByRole('menuitem', { name: /^Mover para/ })).toBeNull();
});

it('CA-4: depois de mover para outra raia o foco está no ⋯ do cartão movido e o status diz o destino', async () => {
  servidor(quadro());
  render(<KanbanBoard boardId={1} />);
  await mover('Primeiro', 'Mover para Feito');
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Cartão movido para Feito'));
  expect(menuDe('Primeiro')).toHaveFocus();
  expect(within(raia('Feito')).getByText('Primeiro')).toBeVisible();
});

it('CA-4: depois de "Subir" o foco fica no ⋯ do cartão, o menu fecha e o status diz "para cima"', async () => {
  servidor(quadro());
  render(<KanbanBoard boardId={1} />);
  await mover('Segundo', 'Subir');
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Cartão movido para cima'));
  expect(menuDe('Segundo')).toHaveFocus();
  expect(menuDe('Segundo')).toHaveAttribute('aria-expanded', 'false');
});

const recusas: Array<[string, () => Promise<Response>, string]> = [
  ['400', () => Promise.resolve(Response.json({ message: 'position fora das posições da raia' }, { status: 400 })), 'position fora das posições da raia'],
  ['404', () => Promise.resolve(Response.json({ message: 'Cartão não encontrado' }, { status: 404 })), 'Cartão não encontrado'],
  ['falha de rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Tente novamente.'],
];

it.each(recusas)('CA-5: mover com %s devolve o cartão e mostra o alerta', async (caso, recusa, mensagem) => {
  const api = servidor(quadro(), (method, url) => (method === 'POST' && url.endsWith('/move') ? recusa() : undefined));
  render(<KanbanBoard boardId={1} />);
  await mover('Primeiro', 'Mover para Feito');
  const alerta = await screen.findByRole('alert');
  expect(alerta).toHaveTextContent('Não foi possível mover o cartão “Primeiro”.');
  expect(alerta).toHaveTextContent(mensagem);
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(titulosDa('Feito')).toEqual([]);
  expect(raia('A fazer')).toHaveAccessibleDescription('2 cartões');
  const buscas = () => api.mock.calls.filter(([url, init]) => (init?.method ?? 'GET') === 'GET' && url === '/api/kanban/boards/1').length;
  // Em qualquer falha o quadro é buscado de novo quando a fila esvazia.
  await waitFor(() => expect(buscas()).toBe(2));
});

it('CA-6: dois "Descer" seguidos saem em ordem, um depois do outro, e a tela termina na posição do último', async () => {
  const board = quadro();
  board.lanes[0]!.cards.push(card(5, 'Quinto'));
  const resolvers: Array<() => void> = [];
  const api = servidor(board, (method, url, body) => {
    if (method !== 'POST' || !url.endsWith('/move')) return undefined;
    // Segura a resposta; ao liberar, aplica o movimento como o servidor.
    return new Promise<Response>((resolve) => {
      resolvers.push(() => {
        const lane = board.lanes[0]!;
        const found = lane.cards.find((c) => c.id === 1)!;
        lane.cards = lane.cards.filter((c) => c.id !== 1);
        lane.cards.splice(body.position as number, 0, found);
        resolve(Response.json({ id: 1, laneId: 1, title: 'Primeiro' }));
      });
    });
  });
  render(<KanbanBoard boardId={1} />);
  await mover('Primeiro', 'Descer');
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Segundo', 'Primeiro', 'Quinto']));
  await mover('Primeiro', 'Descer');
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Segundo', 'Quinto', 'Primeiro']));
  // O segundo pedido ainda não saiu: a primeira resposta está pendente.
  expect(writes(api)).toHaveLength(1);
  expect(writes(api)[0]!.body).toEqual({ laneId: 1, position: 1 });
  resolvers[0]!();
  await waitFor(() => expect(resolvers).toHaveLength(2));
  expect(writes(api)[1]!.body).toEqual({ laneId: 1, position: 2 });
  resolvers[1]!();
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Cartão movido para baixo'));
  expect(titulosDa('A fazer')).toEqual(['Segundo', 'Quinto', 'Primeiro']);
});

it('CA-7: o primeiro movimento falha e o segundo é de outro cartão: só o primeiro volta', async () => {
  const board = quadro();
  let solta!: () => void;
  const primeira = new Promise<Response>((resolve) => {
    solta = () => resolve(Response.json({ message: 'recusado' }, { status: 400 }));
  });
  servidor(board, (method, url) => (method === 'POST' && url.endsWith('/cards/1/move') ? primeira : undefined));
  render(<KanbanBoard boardId={1} />);
  await mover('Primeiro', 'Mover para Feito');
  await mover('Terceiro', 'Mover para A fazer');
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Segundo', 'Terceiro']));
  solta();
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo', 'Terceiro']));
  expect(titulosDa('Feito')).toEqual([]);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível mover o cartão “Primeiro”.');
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Cartão movido para A fazer'));
  expect(titulosDa('Fazendo')).toEqual([]);
});

it('CA-9: o primeiro movimento do cartão falha (500) e o segundo passa: a tela termina igual ao servidor', async () => {
  const board = quadro();
  let falha!: () => void;
  const primeira = new Promise<Response>((resolve) => {
    falha = () => resolve(Response.json({ message: 'erro interno' }, { status: 500 }));
  });
  const api = servidor(board, (method, url, body) =>
    method === 'POST' && url.endsWith('/cards/1/move') && body.laneId === 3 ? primeira : undefined);
  render(<KanbanBoard boardId={1} />);
  await mover('Primeiro', 'Mover para Feito');
  await mover('Primeiro', 'Mover para Fazendo');
  await waitFor(() => expect(titulosDa('Fazendo')).toEqual(['Terceiro', 'Primeiro']));
  falha();
  await waitFor(() => expect(writes(api)).toHaveLength(2));
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível mover o cartão “Primeiro”.');
  // O servidor ficou com o cartão em Fazendo; a tela (depois de buscar de novo) mostra o mesmo, e em nenhuma outra raia.
  await waitFor(() => expect(titulosDa('Fazendo')).toEqual(['Terceiro', 'Primeiro']));
  expect(titulosDa('A fazer')).toEqual(['Segundo']);
  expect(titulosDa('Feito')).toEqual([]);
  expect(board.lanes[1]!.cards.map((c) => c.title)).toEqual(['Terceiro', 'Primeiro']);
});
