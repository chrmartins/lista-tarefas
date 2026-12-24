import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { card, quadro, titulosDa, writes } from './cartoes-api';
import {
  arrastarEsoltar, descer, espaco, ficha, itensDa, laneEl, linhaDe, mover, servidor, simularLayout, soltar, xDaRaia, yEntre,
} from './arrasto-api';

beforeEach(() => {
  simularLayout();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (Element.prototype as { animate?: unknown }).animate;
});

const pronto = async () => {
  await screen.findByRole('region', { name: 'A fazer' });
};

function quadroComQuarto() {
  const board = quadro();
  board.lanes[1]!.cards.push(card(4, 'Quarto'));
  return board;
}

it('CA-1: soltar entre dois cartões de outra raia põe o cartão ali na hora, envia a posição e a ordem é a mesma ao recarregar', async () => {
  const board = quadroComQuarto();
  const api = servidor(board);
  const { unmount } = render(<KanbanBoard boardId={1} />);
  await pronto();
  await arrastarEsoltar('Primeiro', xDaRaia(1), yEntre(1));
  expect(titulosDa('Fazendo')).toEqual(['Terceiro', 'Primeiro', 'Quarto']);
  expect(titulosDa('A fazer')).toEqual(['Segundo']);
  await waitFor(() => expect(writes(api)).toEqual([{ method: 'POST', url: '/api/kanban/cards/1/move', body: { laneId: 2, position: 1 } }]));
  unmount();
  render(<KanbanBoard boardId={1} />);
  await pronto();
  expect(titulosDa('Fazendo')).toEqual(['Terceiro', 'Primeiro', 'Quarto']);
});

it('CA-2: soltar mais abaixo ou mais acima na mesma raia reordena na hora e a ordem é a mesma ao recarregar', async () => {
  const board = quadro();
  board.lanes[0]!.cards.push(card(5, 'Quinto'));
  const api = servidor(board);
  const { unmount } = render(<KanbanBoard boardId={1} />);
  await pronto();
  // Primeiro (topo) até o fim da raia.
  await arrastarEsoltar('Primeiro', xDaRaia(0), 400);
  expect(titulosDa('A fazer')).toEqual(['Segundo', 'Quinto', 'Primeiro']);
  await waitFor(() => expect(writes(api).at(-1)).toEqual({ method: 'POST', url: '/api/kanban/cards/1/move', body: { laneId: 1, position: 2 } }));
  // Quinto (meio) até o topo.
  await arrastarEsoltar('Quinto', xDaRaia(0), 45);
  expect(titulosDa('A fazer')).toEqual(['Quinto', 'Segundo', 'Primeiro']);
  await waitFor(() => expect(writes(api).at(-1)).toEqual({ method: 'POST', url: '/api/kanban/cards/5/move', body: { laneId: 1, position: 0 } }));
  unmount();
  render(<KanbanBoard boardId={1} />);
  await pronto();
  expect(titulosDa('A fazer')).toEqual(['Quinto', 'Segundo', 'Primeiro']);
});

it('CA-3: durante o arrasto o original vira espaço tracejado, o destino mostra o espaço no ponto de queda, a raia fica destacada e a ficha acompanha o ponteiro', async () => {
  servidor(quadroComQuarto());
  render(<KanbanBoard boardId={1} />);
  await pronto();
  const origem = linhaDe('Primeiro');
  descer(origem, 20, 20);
  mover(23, 22);
  expect(ficha()).toBeNull();
  expect(origem).not.toHaveAttribute('data-dragging');
  mover(xDaRaia(1), yEntre(1));
  expect(origem).toHaveAttribute('data-dragging', 'true');
  expect(ficha()).toHaveTextContent('Primeiro');
  expect(ficha()).toHaveAttribute('aria-hidden', 'true');
  expect(itensDa('Fazendo')).toEqual(['Terceiro', '·', 'Quarto']);
  expect(espaco()).toHaveStyle({ height: `${origem.getBoundingClientRect().height}px` });
  expect(laneEl('Fazendo')).toHaveAttribute('data-drop-over', 'true');
  expect(laneEl('A fazer')).not.toHaveAttribute('data-drop-over');
  const antes = (ficha() as HTMLElement).style.transform;
  mover(xDaRaia(2), 100);
  expect(laneEl('Feito')).toHaveAttribute('data-drop-over', 'true');
  expect(laneEl('Fazendo')).not.toHaveAttribute('data-drop-over');
  expect(itensDa('Fazendo')).toEqual(['Terceiro', 'Quarto']);
  expect(itensDa('Feito')).toEqual(['·']);
  expect((ficha() as HTMLElement).style.transform).not.toBe(antes);
  soltar(xDaRaia(2), 100);
  expect(ficha()).toBeNull();
  expect(espaco()).toBeNull();
  expect(laneEl('Feito')).not.toHaveAttribute('data-drop-over');
});

it('CA-3: sem movimento reduzido a ficha cria a animação de levantar; com movimento reduzido nenhuma animação é criada', async () => {
  const animate = vi.fn();
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, writable: true, value: animate });
  servidor(quadro());
  const { unmount } = render(<KanbanBoard boardId={1} />);
  await pronto();
  const arrastar = () => {
    descer(linhaDe('Primeiro'), 20, 20);
    mover(60, 60);
    soltar(60, 60);
  };
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));
  arrastar();
  expect(animate).toHaveBeenCalledTimes(1);
  unmount();
  animate.mockClear();
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
  render(<KanbanBoard boardId={1} />);
  await pronto();
  arrastar();
  expect(ficha()).toBeNull();
  expect(animate).not.toHaveBeenCalled();
});

type Caminho = [string, () => void];
const caminhosDeDevolver: Caminho[] = [
  ['soltar fora de qualquer raia', () => { mover(xDaRaia(1), 100); soltar(2000, 2000); }],
  ['apertar Esc', () => { mover(xDaRaia(1), 100); fireEvent.keyDown(window, { key: 'Escape' }); }],
  ['soltar na posição de origem', () => { mover(xDaRaia(0), 45); soltar(xDaRaia(0), 45); }],
];

it.each(caminhosDeDevolver)('CA-4: %s devolve o cartão, não envia nada e não mostra erro', async (_nome, terminar) => {
  const api = servidor(quadro());
  render(<KanbanBoard boardId={1} />);
  await pronto();
  descer(linhaDe('Primeiro'), 20, 20);
  mover(40, 40);
  expect(ficha()).not.toBeNull();
  terminar();
  expect(ficha()).toBeNull();
  expect(espaco()).toBeNull();
  expect(linhaDe('Primeiro')).not.toHaveAttribute('data-dragging');
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(titulosDa('Fazendo')).toEqual(['Terceiro']);
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(writes(api)).toEqual([]);
  expect(api.mock.calls.filter(([url]) => url === '/api/kanban/boards/1')).toHaveLength(1);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('CA-5: mover menos de 6 px e soltar é um clique e abre o diálogo; depois de um arrasto de verdade o clique residual não abre', async () => {
  servidor(quadro());
  render(<KanbanBoard boardId={1} />);
  await pronto();
  const botao = () => within(linhaDe('Primeiro')).getByRole('button', { name: /^Primeiro/ });
  descer(linhaDe('Primeiro'), 20, 20);
  mover(23, 22);
  soltar(23, 22);
  fireEvent.click(botao());
  expect(screen.getByRole('dialog')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('dialog')).toBeNull();

  // Soltar fora de uma raia: o cartão fica no lugar e o navegador ainda solta o clique sobre ele.
  await arrastarEsoltar('Primeiro', 2000, 2000);
  fireEvent.click(botao());
  expect(screen.queryByRole('dialog')).toBeNull();
  // O bloqueio vale para um clique só: o seguinte abre.
  fireEvent.click(botao());
  expect(screen.getByRole('dialog')).toBeVisible();
});

it('CA-5: apertar o ⋯ ou um item do menu aberto não inicia arrasto', async () => {
  servidor(quadro());
  render(<KanbanBoard boardId={1} />);
  await pronto();
  const menu = within(linhaDe('Primeiro')).getByRole('button', { name: 'Ações do cartão' });
  descer(menu, 20, 20);
  mover(80, 80);
  expect(ficha()).toBeNull();
  soltar(80, 80);
  // O `DropdownMenu` abre no apertar do botão do mouse, como no navegador.
  fireEvent.mouseDown(menu, { button: 0 });
  const item = await screen.findByRole('menuitem', { name: 'Mover para Feito' });
  descer(item, 20, 20);
  mover(80, 80);
  expect(ficha()).toBeNull();
  expect(linhaDe('Primeiro')).not.toHaveAttribute('data-dragging');
});

it('CA-5: com o diálogo do cartão aberto nenhum cartão inicia arrasto', async () => {
  servidor(quadro());
  render(<KanbanBoard boardId={1} />);
  await pronto();
  fireEvent.click(within(linhaDe('Segundo')).getByRole('button', { name: /^Segundo/ }));
  expect(screen.getByRole('dialog')).toBeVisible();
  descer(linhaDe('Primeiro'), 20, 20);
  mover(80, 80);
  expect(ficha()).toBeNull();
  descer(screen.getByRole('textbox', { name: 'Título' }), 20, 20);
  mover(80, 80);
  expect(ficha()).toBeNull();
});

const recusas: Array<[string, () => Promise<Response>, string]> = [
  ['400', () => Promise.resolve(Response.json({ message: 'position fora das posições da raia' }, { status: 400 })), 'position fora das posições da raia'],
  ['404', () => Promise.resolve(Response.json({ message: 'Cartão não encontrado' }, { status: 404 })), 'Cartão não encontrado'],
  ['falha de rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Tente novamente.'],
];

it.each(recusas)('CA-8: soltar com %s devolve o cartão ao lugar de antes e mostra o alerta; em qualquer falha o quadro é buscado de novo', async (caso, recusa, mensagem) => {
  const api = servidor(quadro(), (method, url) => (method === 'POST' && url.endsWith('/move') ? recusa() : undefined));
  render(<KanbanBoard boardId={1} />);
  await pronto();
  await arrastarEsoltar('Primeiro', xDaRaia(2), 100);
  const alerta = await screen.findByRole('alert');
  expect(alerta).toHaveTextContent('Não foi possível mover o cartão “Primeiro”.');
  expect(alerta).toHaveTextContent(mensagem);
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(titulosDa('Feito')).toEqual([]);
  const buscas = () => api.mock.calls.filter(([url, init]) => (init?.method ?? 'GET') === 'GET' && url === '/api/kanban/boards/1').length;
  await waitFor(() => expect(buscas()).toBe(2));
});

it('CA-9: dois arrastos rápidos do mesmo cartão saem em ordem, com as respostas em qualquer ordem, e a tela termina no último', async () => {
  const board = quadroComQuarto();
  const resolvers: Array<() => void> = [];
  const api = servidor(board, (method, url, body) => {
    const move = /cards\/(\d+)\/move/.exec(url);
    if (method !== 'POST' || !move) return undefined;
    return new Promise<Response>((resolve) => {
      resolvers.push(() => {
        const found = board.lanes.flatMap((lane) => lane.cards).find((c) => c.id === Number(move[1]))!;
        for (const lane of board.lanes) lane.cards = lane.cards.filter((c) => c.id !== found.id);
        board.lanes.find((lane) => lane.id === body.laneId)!.cards.splice(body.position as number, 0, found);
        resolve(Response.json({ id: found.id, laneId: body.laneId, title: found.title }));
      });
    });
  });
  render(<KanbanBoard boardId={1} />);
  await pronto();
  await arrastarEsoltar('Primeiro', xDaRaia(2), 100);
  await waitFor(() => expect(titulosDa('Feito')).toEqual(['Primeiro']));
  await arrastarEsoltar('Primeiro', xDaRaia(1), yEntre(1));
  await waitFor(() => expect(titulosDa('Fazendo')).toEqual(['Terceiro', 'Primeiro', 'Quarto']));
  // O segundo pedido espera o primeiro responder.
  expect(writes(api)).toHaveLength(1);
  expect(writes(api)[0]!.body).toEqual({ laneId: 3, position: 0 });
  resolvers[0]!();
  await waitFor(() => expect(resolvers).toHaveLength(2));
  expect(writes(api)[1]!.body).toEqual({ laneId: 2, position: 1 });
  resolvers[1]!();
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Cartão movido para Fazendo'));
  expect(titulosDa('Fazendo')).toEqual(['Terceiro', 'Primeiro', 'Quarto']);
  expect(titulosDa('Feito')).toEqual([]);
});
