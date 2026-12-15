import { act, fireEvent, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { recado } from './mural-api';

/** Tela de mouse e larga: o `matchMedia` falso só vale para a consulta do ponteiro fino (o movimento reduzido fica falso). */
export function telaDeMouse() {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('pointer: fine'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

/** Celular (ou tela de toque): o `matchMedia` falso só vale para a consulta da grade, com `max-width: 767px` ou `pointer: coarse`. */
export function telaDeCelular() {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width: 767px') || query.includes('pointer: coarse'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

/** O jsdom não tem layout: o mural passa a medir 800 px (50rem com 1rem = 16 px, o padrão do jsdom). */
export function muralDe800px() {
  const caixa = (width: number, height: number) => ({ left: 0, top: 0, width, height, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  // Os outros elementos ficam com a caixa vazia, como o jsdom já devolve.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.matches('.mural') ? caixa(800, 640) : caixa(0, 0);
  });
}

type Ponteiro = 'mouse' | 'touch';
export const descer = (el: Element, x: number, y: number, pointerType: Ponteiro = 'mouse') =>
  fireEvent.pointerDown(el, { pointerId: 1, button: 0, clientX: x, clientY: y, pointerType });
export const mover = (x: number, y: number, pointerType: Ponteiro = 'mouse') =>
  fireEvent.pointerMove(window, { pointerId: 1, clientX: x, clientY: y, pointerType });
export const soltar = (x: number, y: number, pointerType: Ponteiro = 'mouse') =>
  fireEvent.pointerUp(window, { pointerId: 1, clientX: x, clientY: y, pointerType });

/** Deixa as microtarefas correrem (o cache muda depois do `await` que cancela a carga em andamento). */
export const esvaziar = () => act(async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
});

export const alca = (texto: string) => within(recado(texto)).getByRole('button', { name: 'Redimensionar recado' });
export const mais = (texto: string) => within(recado(texto)).getByRole('button', { name: 'Ações do recado' });
/** Posição, tamanho e camada desenhados do recado. */
export const caixa = (texto: string) => {
  const style = recado(texto).style;
  return { x: style.getPropertyValue('--note-x'), y: style.getPropertyValue('--note-y'), w: style.getPropertyValue('--note-w'), h: style.getPropertyValue('--note-h'), z: style.zIndex };
};
/** O anúncio para leitor de tela (o `role="status"` acima do painel), sem o espaço que repete a fala. */
export const anuncio = () => (screen.getAllByRole('status').find((el) => el.tagName === 'P')?.textContent ?? '').trim();
/** O anúncio como está no DOM (com o espaço do fim, quando o texto se repete). */
export const anuncioCru = () => screen.getAllByRole('status').find((el) => el.tagName === 'P')?.textContent ?? '';
