import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { abrirCartao, abrirNovo, campoDescricao, campoTitulo, digitar, mockApi, raia, titulosDa } from './cartoes-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

const recusas: Array<[string, () => Promise<Response>, string]> = [
  ['400', () => Promise.resolve(Response.json({ message: 'title é obrigatório e deve ter de 1 a 200 caracteres' }, { status: 400 })), 'title é obrigatório e deve ter de 1 a 200 caracteres'],
  ['404', () => Promise.resolve(Response.json({ message: 'cartão não encontrado' }, { status: 404 })), 'cartão não encontrado'],
  ['falha de rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Tente novamente.'],
];

it.each(recusas)('CA-8: criar com %s desfaz o cartão e mostra o alerta com o título', async (_caso, recusa, mensagem) => {
  mockApi(undefined, (method) => (method === 'POST' ? recusa() : undefined));
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Fazendo');
  digitar(campoTitulo(), 'Quarto');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  const alerta = await screen.findByRole('alert');
  expect(alerta).toHaveTextContent('Não foi possível criar o cartão “Quarto”.');
  expect(alerta).toHaveTextContent(mensagem);
  expect(titulosDa('Fazendo')).toEqual(['Terceiro']);
  expect(raia('Fazendo')).toHaveAccessibleDescription('1 cartão');
});

it.each(recusas)('CA-8: editar com %s devolve título e descrição de antes e mostra o alerta', async (_caso, recusa, mensagem) => {
  mockApi(undefined, (method) => (method === 'PATCH' ? recusa() : undefined));
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Segundo');
  digitar(campoTitulo(), 'Segundo editado');
  digitar(campoDescricao(), '');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  const alerta = await screen.findByRole('alert');
  expect(alerta).toHaveTextContent('Não foi possível salvar o cartão “Segundo”.');
  expect(alerta).toHaveTextContent(mensagem);
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  // A descrição de volta: o cartão volta a abrir com o texto de antes.
  await abrirCartao('Segundo');
  expect(campoDescricao()).toHaveValue('com texto');
});

it.each(recusas)('CA-8: excluir com %s põe o cartão de volta no lugar e mostra o alerta', async (_caso, recusa, mensagem) => {
  mockApi(undefined, (method) => (method === 'DELETE' ? recusa() : undefined));
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Primeiro');
  fireEvent.click(screen.getByRole('button', { name: 'Excluir cartão' }));
  fireEvent.click(screen.getAllByRole('button', { name: 'Excluir' })[0]);
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível excluir o cartão “Primeiro”.'));
  expect(screen.getByRole('alert')).toHaveTextContent(mensagem);
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(raia('A fazer')).toHaveAccessibleDescription('2 cartões');
});
