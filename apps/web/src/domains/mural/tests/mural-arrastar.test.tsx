import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { nota, recado, servidorDoMural, textoDo } from './mural-api';
import { caixa, descer, esvaziar, mover, muralDe800px, soltar, telaDeMouse } from './gestos-api';

beforeEach(() => {
  telaDeMouse();
  muralDe800px();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function abrir() {
  const api = servidorDoMural([nota(1, 'Ligar'), nota(2, 'Outro')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  return api;
}

const painel = () => screen.getByRole('region', { name: 'Mural' });
const campoAberto = () => screen.queryByRole('textbox', { name: 'Texto do recado' });

it('CA-1: arrastar com o mouse por mais de 6 px leva o recado junto, por cima dos outros, e ao soltar o PATCH leva x e y em rem', async () => {
  const api = await abrir();
  // Ligar em (2, 2); 1rem = 16 px.
  descer(textoDo('Ligar'), 100, 100);
  mover(110, 100);
  mover(132, 116);
  expect(recado('Ligar')).toHaveAttribute('data-dragging');
  expect(caixa('Ligar')).toMatchObject({ x: '4rem', y: '3rem' });
  expect(Number(caixa('Ligar').z)).toBeGreaterThan(Number(caixa('Outro').z));
  expect(api.writes).toEqual([]);

  soltar(132, 116);
  await esvaziar();
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { x: 4, y: 3 } }]);
  await waitFor(() => expect(recado('Ligar')).not.toHaveAttribute('data-dragging'));
  // Depois de soltar ele fica no lugar novo e na camada nova, acima do Outro.
  expect(caixa('Ligar')).toMatchObject({ x: '4rem', y: '3rem' });
  expect(Number(caixa('Ligar').z)).toBeGreaterThan(Number(caixa('Outro').z));
});

it('CA-2: até 6 px entre apertar e soltar nada se move e a edição abre, sem pedido', async () => {
  const api = await abrir();
  descer(textoDo('Ligar'), 100, 100);
  mover(106, 100);
  expect(recado('Ligar')).not.toHaveAttribute('data-dragging');
  soltar(106, 100);
  fireEvent.click(textoDo('Ligar'));
  expect(await screen.findByRole('textbox', { name: 'Texto do recado' })).toHaveValue('Ligar');
  expect(caixa('Ligar')).toMatchObject({ x: '2rem', y: '2rem' });
  expect(api.writes).toEqual([]);
});

it('CA-2: depois de um arrasto de verdade, o clique residual não abre a edição', async () => {
  const api = await abrir();
  descer(textoDo('Ligar'), 100, 100);
  mover(140, 100);
  soltar(140, 100);
  fireEvent.click(textoDo('Ligar'));
  await esvaziar();
  expect(campoAberto()).not.toBeInTheDocument();
  expect(api.writes).toHaveLength(1);
  // O clique seguinte, sem arrasto, abre.
  fireEvent.click(textoDo('Ligar'));
  expect(await screen.findByRole('textbox', { name: 'Texto do recado' })).toBeInTheDocument();
});

it('CA-3: o recado para nas bordas esquerda, de cima e direita, e levado abaixo do fim o mural cresce até ele', async () => {
  const api = await abrir();
  expect(painel().style.getPropertyValue('--mural-h')).toBe('40rem');
  descer(textoDo('Ligar'), 100, 100);
  mover(110, 100);
  mover(-900, -900);
  expect(caixa('Ligar')).toMatchObject({ x: '0rem', y: '0rem' });
  // Mural de 50rem, recado de 14: o x para em 36.
  mover(5000, 100);
  expect(caixa('Ligar')).toMatchObject({ x: '36rem', y: '2rem' });
  // 60rem para baixo: y = 62, o mural vai até 62 + 14 + 6.
  mover(100, 100 + 60 * 16);
  expect(caixa('Ligar')).toMatchObject({ y: '62rem' });
  expect(painel().style.getPropertyValue('--mural-h')).toBe('82rem');
  soltar(100, 100 + 60 * 16);
  await esvaziar();
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { x: 2, y: 62 } }]);
});

it('CA-3: Esc durante o arrasto devolve o recado ao lugar de antes, sem pedido, e o clique que vem depois não abre a edição', async () => {
  const api = await abrir();
  descer(textoDo('Ligar'), 100, 100);
  mover(110, 100);
  mover(300, 400);
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(recado('Ligar')).not.toHaveAttribute('data-dragging');
  expect(caixa('Ligar')).toMatchObject({ x: '2rem', y: '2rem', z: '1' });
  // O ponteiro continua andando e solta: nada mais acontece.
  mover(400, 400);
  soltar(400, 400);
  fireEvent.click(textoDo('Ligar'));
  await esvaziar();
  expect(campoAberto()).not.toBeInTheDocument();
  expect(api.writes).toEqual([]);
});

it('CA-3: o toque não inicia arrasto', async () => {
  const api = await abrir();
  descer(textoDo('Ligar'), 100, 100, 'touch');
  mover(200, 200, 'touch');
  expect(recado('Ligar')).not.toHaveAttribute('data-dragging');
  soltar(200, 200, 'touch');
  await esvaziar();
  expect(api.writes).toEqual([]);
});
