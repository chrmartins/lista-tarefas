import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { quadro, titulosDa, writes } from './cartoes-api';
import { descer, espaco, ficha, itensDa, linhaDe, mover, passar, quadroRolavel, servidor, simularLayout, soltar, xDaRaia } from './arrasto-api';

const kanbanCss = readFileSync(join(__dirname, '../kanban.css'), 'utf8').replace(/@reference[^\n]*\n/, '');

beforeEach(() => {
  simularLayout();
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (Element.prototype as { animate?: unknown }).animate;
  document.querySelectorAll('style[data-teste]').forEach((el) => el.remove());
});

/** Carrega o quadro com o relógio real e só então liga o falso (setTimeout e quadros de animação), como manda o aprendizado do relógio. */
async function abrir(board = quadro()) {
  const api = servidor(board);
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'Date'] });
  return api;
}

const tocar = (titulo: string, x = 20, y = 20) => descer(linhaDe(titulo), x, y, 'touch');
const andar = (x: number, y: number) => mover(x, y, 'touch');
const levantar = (x: number, y: number) => soltar(x, y, 'touch');
/** `touchmove` na janela: devolve `true` se o navegador ainda poderia rolar (ninguém chamou `preventDefault`). */
const dedoRola = () => fireEvent.touchMove(window);

it('CA-6: o dedo que anda mais de 6 px antes dos 300 ms é rolagem: nada começa, o touchmove fica livre e nenhum cartão é movido', async () => {
  const api = await abrir();
  tocar('Primeiro');
  passar(100);
  andar(60, 24);
  passar(400);
  expect(ficha()).toBeNull();
  expect(linhaDe('Primeiro')).not.toHaveAttribute('data-dragging');
  expect(dedoRola()).toBe(true);
  andar(xDaRaia(1), 100);
  levantar(xDaRaia(1), 100);
  vi.useRealTimers();
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(writes(api)).toEqual([]);
});

it('CA-6: andar até 6 px segurando não cancela o arrasto, e um toque curto abre o cartão', async () => {
  await abrir();
  tocar('Primeiro');
  andar(24, 22);
  passar(299);
  expect(ficha()).toBeNull();
  passar(1);
  expect(ficha()).not.toBeNull();
  levantar(24, 22);
  expect(ficha()).toBeNull();

  tocar('Segundo');
  passar(120);
  levantar(20, 20);
  passar(400);
  fireEvent.click(screen.getByRole('button', { name: /^Segundo/ }));
  expect(screen.getByRole('dialog')).toBeVisible();
});

it('CA-7: segurar 300 ms e arrastar até outra raia move o cartão; o dedo não rola o quadro, só a borda', async () => {
  const api = await abrir();
  const board = quadroRolavel(0);
  tocar('Primeiro');
  passar(299);
  expect(ficha()).toBeNull();
  expect(dedoRola()).toBe(true);
  passar(1);
  expect(ficha()).not.toBeNull();
  andar(xDaRaia(1), 100);
  expect(dedoRola()).toBe(false);
  passar(160);
  expect(board.scrollLeft).toBe(0);
  expect(itensDa('Fazendo')).toEqual(['Terceiro', '·']);
  levantar(xDaRaia(1), 100);
  vi.useRealTimers();
  await waitFor(() => expect(titulosDa('Fazendo')).toEqual(['Terceiro', 'Primeiro']));
  expect(titulosDa('A fazer')).toEqual(['Segundo']);
  await waitFor(() => expect(writes(api)).toEqual([{ method: 'POST', url: '/api/kanban/cards/1/move', body: { laneId: 2, position: 1 } }]));
});

it('CA-10: com o ponteiro a menos de 48 px da borda o quadro rola a cada quadro até o ponteiro sair; longe das bordas não rola', async () => {
  await abrir();
  const board = quadroRolavel(500);
  tocar('Primeiro');
  passar(300);
  andar(xDaRaia(1), 100);
  passar(160);
  expect(board.scrollLeft).toBe(500);

  // Borda direita (1000 px): 20 px dela.
  andar(980, 100);
  const direita: number[] = [];
  for (let i = 0; i < 4; i++) {
    passar(16);
    direita.push(board.scrollLeft);
  }
  expect(direita[0]).toBeGreaterThan(500);
  expect(direita).toEqual([...direita].sort((a, b) => a - b));
  expect(new Set(direita).size).toBe(4);

  // Saiu da zona: para.
  andar(xDaRaia(1), 100);
  const parou = board.scrollLeft;
  passar(80);
  expect(board.scrollLeft).toBe(parou);

  // Borda esquerda: rola para trás.
  andar(15, 100);
  passar(48);
  expect(board.scrollLeft).toBeLessThan(parou);
  levantar(15, 100);
});

it('CA-10: perto do topo e da base da janela a página rola na vertical', async () => {
  await abrir();
  quadroRolavel(0);
  const rolar = vi.fn();
  vi.stubGlobal('scrollBy', rolar);
  tocar('Primeiro');
  passar(300);
  andar(xDaRaia(1), window.innerHeight - 10);
  passar(32);
  expect(rolar).toHaveBeenCalledWith(0, expect.any(Number));
  expect(rolar.mock.calls.every(([, dy]) => (dy as number) > 0)).toBe(true);
  rolar.mockClear();
  andar(xDaRaia(1), 300);
  passar(32);
  expect(rolar).not.toHaveBeenCalled();
  andar(xDaRaia(1), 10);
  passar(32);
  expect(rolar.mock.calls.every(([, dy]) => (dy as number) < 0)).toBe(true);
  expect(rolar).toHaveBeenCalled();
  levantar(xDaRaia(1), 10);
});

it('CA-14: ao começar o arrasto no toque o cartão ganha data-dragging, o aviso diz que foi pego e o estilo muda; só sem movimento reduzido há a animação de levantar', async () => {
  const style = document.createElement('style');
  style.dataset.teste = '';
  style.textContent = kanbanCss;
  document.head.append(style);
  const animate = vi.fn();
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, writable: true, value: animate });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));
  await abrir();
  const li = linhaDe('Primeiro');
  const repouso = getComputedStyle(li).opacity;
  tocar('Primeiro');
  expect(li).not.toHaveAttribute('data-dragging');
  passar(300);
  expect(li).toHaveAttribute('data-dragging', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('Primeiro: cartão pego');
  expect(getComputedStyle(li).opacity).not.toBe(repouso);
  expect(getComputedStyle(linhaDe('Segundo')).opacity).toBe(repouso);
  expect(animate).toHaveBeenCalledTimes(1);
  levantar(20, 20);
});

it('CA-14: com movimento reduzido o sinal de "pego" é só o estilo estático, sem animação', async () => {
  const style = document.createElement('style');
  style.dataset.teste = '';
  style.textContent = kanbanCss;
  document.head.append(style);
  const animate = vi.fn();
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, writable: true, value: animate });
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
  await abrir();
  const li = linhaDe('Primeiro');
  const repouso = getComputedStyle(li).opacity;
  tocar('Primeiro');
  passar(300);
  expect(li).toHaveAttribute('data-dragging', 'true');
  expect(getComputedStyle(li).opacity).not.toBe(repouso);
  expect(animate).not.toHaveBeenCalled();
  expect(espaco()).toBeNull();
  await act(async () => {});
  levantar(20, 20);
});
