import { act, fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { mockApi, quadro } from './cartoes-api';

export type Quadro = ReturnType<typeof quadro>;

/** O quadro do "servidor", que o POST de movimento altera como a API (índice contado sem o cartão). */
export function servidor(board: Quadro, extra?: (method: string, url: string, body: Record<string, unknown>) => Promise<Response> | undefined) {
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

const rect = (left: number, top: number, width: number, height: number) => ({
  left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}),
});

/**
 * O jsdom não tem layout: este espião dá caixas às raias (280 de largura, uma a cada 300 px), ao quadro (0 a 1000 px)
 * e aos itens de cada lista (50 de altura, um a cada 60 px, a partir de 40), contando o espaço tracejado como um item.
 * Raia i: centro em x = 300 i + 140; item k de uma raia: meio em y = 65 + 60 k.
 */
export function simularLayout() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.matches('.kanban-board')) return rect(0, 0, 1000, 800) as DOMRect;
    if (this.matches('section[data-lane-id]')) {
      const i = [...this.parentElement!.querySelectorAll(':scope > section')].indexOf(this);
      return rect(i * 300, 0, 280, 800) as DOMRect;
    }
    if (this.matches('ul.kanban-cards > li')) {
      const lane = this.closest('section')!;
      const i = [...lane.parentElement!.querySelectorAll(':scope > section')].indexOf(lane);
      const pos = [...this.parentElement!.children].indexOf(this);
      return rect(i * 300 + 10, 40 + pos * 60, 260, 50) as DOMRect;
    }
    return rect(0, 0, 0, 0) as DOMRect;
  });
}

/** Faz o `scrollLeft` do quadro valer (o jsdom não rola) e devolve o quadro. */
export function quadroRolavel(inicial = 0) {
  const board = document.querySelector<HTMLElement>('.kanban-board')!;
  Object.defineProperty(board, 'scrollLeft', { configurable: true, writable: true, value: inicial });
  return board;
}

export const linhaDe = (titulo: string) => screen.getByText(titulo, { selector: '.kanban-card-title' }).closest('li')!;
export const laneEl = (nome: string) => screen.getByRole('region', { name: nome });
export const ficha = () => document.querySelector('.kanban-drag-chip');
export const espaco = () => document.querySelector('.kanban-drop-slot');
/** Os itens da lista da raia na ordem do DOM: o título de cada cartão ou "·" no espaço tracejado. */
export const itensDa = (nome: string) =>
  [...laneEl(nome).querySelectorAll('ul.kanban-cards > li')].map((li) => li.querySelector('.kanban-card-title')?.textContent ?? '·');

/** Centro de uma raia (0 = A fazer) e o y entre dois itens (k = quantos itens ficam acima). */
export const xDaRaia = (i: number) => i * 300 + 140;
export const yEntre = (k: number) => 40 + k * 60 - 5;

type Ponteiro = 'mouse' | 'touch';
export const descer = (el: Element, x: number, y: number, pointerType: Ponteiro = 'mouse') =>
  fireEvent.pointerDown(el, { pointerId: 1, button: 0, clientX: x, clientY: y, pointerType });
export const mover = (x: number, y: number, pointerType: Ponteiro = 'mouse') =>
  fireEvent.pointerMove(window, { pointerId: 1, clientX: x, clientY: y, pointerType });
export const soltar = (x: number, y: number, pointerType: Ponteiro = 'mouse') =>
  fireEvent.pointerUp(window, { pointerId: 1, clientX: x, clientY: y, pointerType });

/** Arrasta com o mouse do centro de um cartão até o ponto, passando pelo limiar, e solta. */
export async function arrastarEsoltar(titulo: string, x: number, y: number) {
  const li = linhaDe(titulo);
  descer(li, 20, 20);
  mover(40, 40);
  mover(x, y);
  soltar(x, y);
  // O movimento otimista começa depois de um `await` (cancelQueries): deixa os microtarefas correrem.
  await act(async () => {
    for (let i = 0; i < 8; i++) await Promise.resolve();
  });
}

/** Roda os efeitos e os quadros do relógio falso. */
export const passar = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
