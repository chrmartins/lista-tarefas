import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { abrirCartao, abrirNovo, botaoNovo, campoDescricao, campoTitulo, caminhosDeFechar, digitar, mockApi, titulosDa, writes } from './cartoes-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

const pendente = () => new Promise<Response>(() => {});

it('CA-3: o topo do cartão novo tem título, Fechar e o campo "Raia"', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  expect(campoTitulo()).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Raia' })).toBeInTheDocument();
});

it('CA-3: o topo do cartão existente tem título, Fechar e o nome da raia em texto, sem campo', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  const dialogo = await abrirCartao('Terceiro');
  expect(campoTitulo()).toHaveValue('Terceiro');
  expect(within(dialogo).getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
  expect(within(dialogo).getByText('Fazendo')).toBeInTheDocument();
  expect(within(dialogo).queryByRole('combobox')).not.toBeInTheDocument();
});

it('CA-7: no cartão existente o foco está na descrição, com o cursor depois do último caractere', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Segundo');
  const campo = campoDescricao() as HTMLTextAreaElement;
  await waitFor(() => expect(campo).toHaveFocus());
  expect(campo.selectionStart).toBe('com texto'.length);
  expect(campo.selectionEnd).toBe('com texto'.length);
});

it('CA-8: o rodapé do cartão novo tem Salvar e Cancelar, sem Excluir cartão', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Excluir cartão' })).not.toBeInTheDocument();
});

it('CA-8: o rodapé do existente tem Excluir cartão antes de Salvar e Cancelar, e a confirmação vem antes de apagar', async () => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Primeiro');
  const nomes = within(screen.getByRole('dialog')).getAllByRole('button').map((botao) => botao.textContent);
  expect(nomes.slice(-3)).toEqual(['Excluir cartão', 'Salvar', 'Cancelar']);
  fireEvent.click(screen.getByRole('button', { name: 'Excluir cartão' }));
  expect(screen.getByRole('alertdialog')).toHaveTextContent('Excluir este cartão?');
  expect(writes(fetchMock)).toHaveLength(0);
});

it.each(caminhosDeFechar)('CA-9: sem nada digitado, %s fecha sem perguntar e o foco volta ao cartão que abriu', async (_caminho, fechar) => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Primeiro');
  fechar();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: /^Primeiro/ })).toHaveFocus());
});

it.each(caminhosDeFechar)('CA-10: com algo digitado, %s pergunta "Descartar alterações?" e "Continuar editando" devolve o foco ao último campo', async (_caminho, fechar) => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Segundo');
  digitar(campoDescricao(), 'com texto e mais');
  fechar();
  const aviso = screen.getByRole('alertdialog');
  expect(aviso).toHaveTextContent('Descartar alterações?');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.click(within(aviso).getByRole('button', { name: 'Continuar editando' }));
  await waitFor(() => expect(campoDescricao()).toHaveFocus());
});

it.each([['Ctrl', { ctrlKey: true }], ['Cmd', { metaKey: true }]])('CA-11: %s+Enter em qualquer campo salva um pedido só, mesmo repetido', async (_tecla, modificador) => {
  const fetchMock = mockApi(undefined, (method) => (method === 'PATCH' ? pendente() : undefined));
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Segundo');
  digitar(campoDescricao(), 'novo texto');
  act(() => {
    fireEvent.keyDown(campoDescricao(), { key: 'Enter', ...modificador });
    fireEvent.keyDown(campoTitulo(), { key: 'Enter', ...modificador });
  });
  await waitFor(() => expect(writes(fetchMock)).toHaveLength(1));
  expect(writes(fetchMock)[0].body).toEqual({ description: 'novo texto' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('CA-11: Ctrl+Enter com título vazio mostra o erro e não envia', async () => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  fireEvent.keyDown(campoTitulo(), { key: 'Enter', ctrlKey: true });
  expect(await screen.findByRole('alert')).toHaveTextContent('Informe um título de 1 a 200 caracteres.');
  expect(writes(fetchMock)).toHaveLength(0);
  expect(titulosDa('Feito')).toEqual([]);
});

it('CA-11: Ctrl+Enter com a confirmação de exclusão aberta não salva', async () => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Primeiro');
  digitar(campoTitulo(), 'Primeiro mudado');
  fireEvent.click(screen.getByRole('button', { name: 'Excluir cartão' }));
  fireEvent.keyDown(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }), { key: 'Enter', ctrlKey: true });
  expect(writes(fetchMock)).toHaveLength(0);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

it('CA-12: o título de 201 caracteres e a descrição de 50.001 não passam dos limites de hoje', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  expect(campoTitulo()).toHaveAttribute('maxlength', '200');
  expect(campoDescricao()).toHaveAttribute('maxlength', '50000');
  expect(screen.getByRole('button', { name: 'Novo cartão', hidden: true })).toBeInTheDocument();
});
