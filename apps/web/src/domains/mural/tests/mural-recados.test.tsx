import { screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Note, NoteColor } from '@lista-tarefas/contracts';
import { render } from '@/test-utils';
import { MuralBoard } from '..';

const nota = (id: number, text: string, color: NoteColor, extra: Partial<Note> = {}): Note => ({
  id, text, color, x: 2, y: 2, width: 14, height: 14, z: id, position: id - 1,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', ...extra,
});

const recados = [
  nota(1, 'Ligar para o contador', 'amarelo', { x: 2, y: 1.5, width: 14, height: 14, z: 3 }),
  nota(2, 'Ideia: modo foco', 'ceu', { x: 20.5, y: 3, width: 11, height: 11, z: 7 }),
  nota(3, 'Senha do Wi-Fi', 'rosa', { x: 36, y: 22.25, width: 20, height: 18, z: 1 }),
];

const estilo = (el: HTMLElement) => ({
  x: el.style.getPropertyValue('--note-x'),
  y: el.style.getPropertyValue('--note-y'),
  w: el.style.getPropertyValue('--note-w'),
  h: el.style.getPropertyValue('--note-h'),
  z: el.style.zIndex,
  cor: el.dataset.color,
  rot: Number.parseFloat(el.style.getPropertyValue('--note-rot')),
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.documentElement.style.fontSize = '';
});

it('CA-5: cada recado é um article com o texto como nome, na posição, no tamanho, na cor e na camada salvos, inclinado de −2° a 2°', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(recados))));
  const { unmount } = render(<MuralBoard />);
  const artigos = await screen.findAllByRole('article');
  expect(artigos.map((artigo) => artigo.getAttribute('aria-labelledby') && document.getElementById(artigo.getAttribute('aria-labelledby')!)?.textContent))
    .toEqual(['Ligar para o contador', 'Ideia: modo foco', 'Senha do Wi-Fi']);
  const ideia = screen.getByRole('article', { name: 'Ideia: modo foco' });
  expect(estilo(ideia)).toMatchObject({ x: '20.5rem', y: '3rem', w: '11rem', h: '11rem', z: '7', cor: 'ceu' });
  expect(estilo(screen.getByRole('article', { name: 'Senha do Wi-Fi' }))).toMatchObject({ x: '36rem', y: '22.25rem', w: '20rem', h: '18rem', z: '1', cor: 'rosa' });
  expect(estilo(screen.getByRole('article', { name: 'Ligar para o contador' }))).toMatchObject({ z: '3', cor: 'amarelo' });
  const rotacoes = artigos.map((artigo) => estilo(artigo).rot);
  expect(rotacoes.every((graus) => graus >= -2 && graus <= 2)).toBe(true);

  // O mesmo recado, aberto de novo, fica com a mesma inclinação.
  unmount();
  render(<MuralBoard />);
  const deNovo = await screen.findAllByRole('article');
  expect(deNovo.map((artigo) => estilo(artigo).rot)).toEqual(rotacoes);
});

it('CA-6: num mural de 60rem o recado salvo em x 90 é desenhado encostado na borda direita, sem nenhum pedido à API além do GET', async () => {
  document.documentElement.style.fontSize = '12.8px';
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('mural') ? 768 : 0;
  });
  const fetchMock = vi.fn(() => Promise.resolve(Response.json([
    nota(1, 'Longe', 'menta', { x: 90, width: 14 }),
    nota(2, 'Perto', 'pessego', { x: 10, width: 14 }),
  ])));
  vi.stubGlobal('fetch', fetchMock);
  render(<MuralBoard />);
  const longe = await screen.findByRole('article', { name: 'Longe' });
  expect(longe.style.getPropertyValue('--note-x')).toBe('46rem');
  expect(screen.getByRole('article', { name: 'Perto' }).style.getPropertyValue('--note-x')).toBe('10rem');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
