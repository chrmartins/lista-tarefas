import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Note } from '@lista-tarefas/contracts';
import { render } from '@/test-utils';
import { MuralBoard } from '..';

const recado: Note = {
  id: 1, text: 'Ligar para o contador', color: 'amarelo', x: 2, y: 2, width: 14, height: 14, z: 1, position: 0,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it('CA-2: com o GET pendente mostra "Carregando o mural…" e nenhum recado', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
  render(<MuralBoard />);
  expect(screen.getByRole('status')).toHaveTextContent('Carregando o mural…');
  expect(screen.queryAllByRole('article')).toHaveLength(0);
  expect(screen.getByRole('heading', { level: 2, name: 'Mural' })).toBeInTheDocument();
});

it.each([
  ['500', () => Promise.resolve(new Response('{}', { status: 500 }))],
  ['rede', () => Promise.reject(new TypeError('Failed to fetch'))],
  ['corpo inválido', () => Promise.resolve(Response.json([{ id: 1, text: 'sem cor', x: 0, y: 0, width: 14, height: 14, z: 1, position: 0 }]))],
  ['corpo que não é lista', () => Promise.resolve(Response.json({ notes: [] }))],
])('CA-3: erro (%s) mostra o alerta e "Tentar de novo" busca de novo e troca o alerta pelos recados', async (_, falha) => {
  const fetchMock = vi.fn().mockImplementationOnce(falha).mockResolvedValue(Response.json([recado]));
  vi.stubGlobal('fetch', fetchMock);
  render(<MuralBoard />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o mural.');
  expect(screen.queryAllByRole('article')).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(await screen.findByRole('article', { name: 'Ligar para o contador' })).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('CA-4: sem recados o painel mostra "Nenhum recado ainda" e o caminho para colar o primeiro', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json([]))));
  render(<MuralBoard />);
  const painel = await screen.findByRole('region', { name: 'Mural' });
  expect(painel).toHaveTextContent('Nenhum recado ainda');
  expect(painel).toHaveTextContent('Use “Novo recado” para colar o primeiro.');
  expect(screen.queryAllByRole('article')).toHaveLength(0);
});

it('CA-4: com recados o vazio não aparece', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json([recado]))));
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar para o contador' });
  expect(screen.queryByText('Nenhum recado ainda')).not.toBeInTheDocument();
});
