import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Note } from '@lista-tarefas/contracts';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { nota, recado, servidorDoMural } from './mural-api';
import { alca, anuncio, anuncioCru, caixa, descer, esvaziar, mais, mover, muralDe800px, soltar, telaDeMouse } from './gestos-api';

beforeEach(() => {
  telaDeMouse();
  muralDe800px();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function abrir(ligar: Partial<Note> = {}) {
  const api = servidorDoMural([nota(1, 'Ligar', 'amarelo', ligar), nota(2, 'Outro')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  return api;
}

const campoAberto = () => screen.queryByRole('textbox', { name: 'Texto do recado' });

it('CA-4: puxar a alça muda largura e altura livres, sem mover o recado nem abrir a edição, e ao soltar o PATCH leva width e height', async () => {
  const api = await abrir();
  // Ligar: (2, 2), 14x14; 1rem = 16 px.
  descer(alca('Ligar'), 200, 200);
  expect(recado('Ligar')).toHaveAttribute('data-resizing');
  mover(232, 184);
  expect(caixa('Ligar')).toMatchObject({ x: '2rem', y: '2rem', w: '16rem', h: '13rem' });
  expect(Number(caixa('Ligar').z)).toBeGreaterThan(Number(caixa('Outro').z));
  soltar(232, 184);
  fireEvent.click(alca('Ligar'));
  await esvaziar();
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { width: 16, height: 13 } }]);
  expect(recado('Ligar')).not.toHaveAttribute('data-resizing');
  expect(caixa('Ligar')).toMatchObject({ x: '2rem', y: '2rem', w: '16rem', h: '13rem' });
  expect(campoAberto()).not.toBeInTheDocument();
  expect(anuncio()).toBe('Recado com 16 por 13');
});

it('CA-4: o tamanho fica entre 10x8 e 28x24 e não passa da borda direita do mural', async () => {
  const api = await abrir({ x: 30 });
  descer(alca('Ligar'), 200, 200);
  mover(-2000, -2000);
  expect(caixa('Ligar')).toMatchObject({ w: '10rem', h: '8rem' });
  mover(200, 2000);
  expect(caixa('Ligar')).toMatchObject({ h: '24rem' });
  // Mural de 50rem, recado em x = 30: a largura para em 20 (o limite de 28 vale no mural largo).
  mover(2000, 2000);
  expect(caixa('Ligar')).toMatchObject({ x: '30rem', w: '20rem', h: '24rem' });
  soltar(2000, 2000);
  await esvaziar();
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { width: 20, height: 24 } }]);
});

it('CA-4: no mural largo a largura para em 28', async () => {
  await abrir();
  descer(alca('Ligar'), 200, 200);
  mover(2000, 200);
  expect(caixa('Ligar')).toMatchObject({ w: '28rem' });
});

it('CA-4: Esc no meio devolve o tamanho de antes, sem pedido', async () => {
  const api = await abrir();
  descer(alca('Ligar'), 200, 200);
  mover(300, 300);
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(recado('Ligar')).not.toHaveAttribute('data-resizing');
  expect(caixa('Ligar')).toMatchObject({ w: '14rem', h: '14rem', z: '1' });
  soltar(300, 300);
  await esvaziar();
  expect(api.writes).toEqual([]);
});

const apertar = async (el: Element, key: string, shiftKey = false) => {
  fireEvent.keyDown(el, { key, shiftKey });
  await esvaziar();
};

it('CA-5: com o foco na alça, as setas mudam 1rem (Shift, 4rem) dentro dos limites, anunciam o tamanho e salvam a cada tecla', async () => {
  const api = await abrir({ width: 15, height: 11 });
  const handle = alca('Ligar');
  expect(handle).toHaveAccessibleDescription('Setas mudam o tamanho em 1 rem; com Shift, em 4.');
  handle.focus();
  await apertar(handle, 'ArrowRight');
  expect(caixa('Ligar')).toMatchObject({ w: '16rem', h: '11rem' });
  await apertar(handle, 'ArrowDown');
  expect(caixa('Ligar')).toMatchObject({ w: '16rem', h: '12rem' });
  expect(anuncio()).toBe('Recado com 16 por 12');
  await apertar(handle, 'ArrowLeft', true);
  expect(caixa('Ligar')).toMatchObject({ w: '12rem', h: '12rem' });
  await apertar(handle, 'ArrowUp', true);
  expect(caixa('Ligar')).toMatchObject({ w: '12rem', h: '8rem' });
  // No limite: o anúncio repete, o tamanho e o servidor não mudam.
  await apertar(handle, 'ArrowUp');
  expect(caixa('Ligar')).toMatchObject({ h: '8rem' });
  // O mesmo texto de novo ganha um espaço no fim, para o leitor de tela falar outra vez.
  expect(anuncioCru()).toBe('Recado com 12 por 8\u00a0');
  expect(api.writes.map((w) => w.body)).toEqual([
    { width: 16, height: 11 }, { width: 16, height: 12 }, { width: 12, height: 12 }, { width: 12, height: 8 },
  ]);
  expect(handle).toHaveFocus();
});

it('CA-6: "Mover para frente" põe o recado acima de todos, manda PATCH { front: true }, devolve o foco ao ⋯ e anuncia', async () => {
  const api = await abrir();
  expect(Number(caixa('Ligar').z)).toBeLessThan(Number(caixa('Outro').z));
  fireEvent.click(mais('Ligar'));
  fireEvent.click(within(recado('Ligar')).getByRole('button', { name: 'Mover para frente' }));
  await esvaziar();
  expect(mais('Ligar')).toHaveAttribute('aria-expanded', 'false');
  expect(mais('Ligar')).toHaveFocus();
  expect(Number(caixa('Ligar').z)).toBeGreaterThan(Number(caixa('Outro').z));
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { front: true } }]);
  expect(anuncio()).toBe('Recado trazido para a frente');
});

it('CA-7: "Tamanho" marca o atual; escolher "Grande" aplica 20x18, manda o PATCH, devolve o foco ao ⋯ e anuncia', async () => {
  const api = await abrir();
  fireEvent.click(mais('Ligar'));
  const tamanhos = within(recado('Ligar')).getByRole('group', { name: 'Tamanho' });
  expect(within(tamanhos).getAllByRole('button').map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([
    ['Pequeno', 'false'], ['Médio', 'true'], ['Grande', 'false'],
  ]);
  fireEvent.click(within(tamanhos).getByRole('button', { name: 'Grande' }));
  await esvaziar();
  expect(caixa('Ligar')).toMatchObject({ x: '2rem', w: '20rem', h: '18rem' });
  expect(mais('Ligar')).toHaveFocus();
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { width: 20, height: 18 } }]);
  expect(anuncio()).toBe('Recado grande, com 20 por 18');
  fireEvent.click(mais('Ligar'));
  expect(within(recado('Ligar')).getByRole('button', { name: 'Grande' })).toHaveAttribute('aria-pressed', 'true');
});

it('CA-7: "Grande" num recado perto da borda direita recua para a esquerda e o PATCH leva o x', async () => {
  const api = await abrir({ x: 36 });
  fireEvent.click(mais('Ligar'));
  fireEvent.click(within(recado('Ligar')).getByRole('button', { name: 'Grande' }));
  await esvaziar();
  // Mural de 50rem: 20 de largura cabem a partir de 30.
  expect(caixa('Ligar')).toMatchObject({ x: '30rem', w: '20rem', h: '18rem' });
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { width: 20, height: 18, x: 30 } }]);
});
