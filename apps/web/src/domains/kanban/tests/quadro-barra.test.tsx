import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { abrirCartao, botaoNovo, campoTitulo, digitar, mockApi, titulosDa, writes } from './cartoes-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

const barra = () => screen.getByRole('group', { name: 'Ações do quadro' });
const pendente = () => new Promise<Response>(() => {});

it('CA-14: a barra fica no cabeçalho, junto do título "Kanban", com "Nova raia" e depois "Novo cartão"', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  const titulo = await screen.findByRole('heading', { level: 2, name: 'Reforma' });
  expect(titulo.parentElement?.parentElement).toBe(barra().parentElement);
  expect(within(barra()).getAllByRole('button').map((botao) => botao.textContent?.replace(/^\+\s*/, ''))).toEqual(['Nova raia', 'Novo cartão']);
  // O título vem antes da barra no HTML (a ordem de leitura e do Tab).
  expect(titulo.compareDocumentPosition(barra()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it('CA-14: nenhuma raia tem "Novo cartão" no pé e o quadro não termina com a coluna "Nova raia"', async () => {
  mockApi();
  const { container } = render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  for (const regiao of screen.getAllByRole('region')) {
    expect(within(regiao).queryByRole('button', { name: 'Novo cartão' })).not.toBeInTheDocument();
  }
  expect(screen.getAllByRole('button', { name: 'Novo cartão' })).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: /Nova raia/ })).toHaveLength(1);
  expect(container.querySelector('.kanban-board')).not.toContainElement(screen.getByRole('button', { name: /Nova raia/ }));
});

it('CA-15: "Novo cartão" abre o diálogo com o campo "Raia": as raias na ordem do quadro, a primeira escolhida', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(botaoNovo());
  const campo = screen.getByRole('combobox', { name: 'Raia' });
  expect(within(campo).getAllByRole('option').map((opcao) => opcao.textContent)).toEqual(['A fazer', 'Fazendo', 'Feito']);
  expect(campo).toHaveValue('1');
});

it('CA-15: sem mexer no campo, "Salvar" cria no fim da primeira raia', async () => {
  const fetchMock = mockApi(undefined, (method) => (method === 'POST' ? pendente() : undefined));
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(botaoNovo());
  digitar(campoTitulo(), 'Na primeira');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo', 'Na primeira']));
  expect(writes(fetchMock)).toEqual([{ method: 'POST', url: '/api/kanban/lanes/1/cards', body: { title: 'Na primeira' } }]);
});

it('CA-15: escolher uma raia que não é a primeira cria o cartão no fim dela, e só nela', async () => {
  const fetchMock = mockApi(undefined, (method) => (method === 'POST' ? pendente() : undefined));
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(botaoNovo());
  fireEvent.change(screen.getByRole('combobox', { name: 'Raia' }), { target: { value: '3' } });
  digitar(campoTitulo(), 'Na terceira');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(titulosDa('Feito')).toEqual(['Na terceira']));
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(writes(fetchMock)).toEqual([{ method: 'POST', url: '/api/kanban/lanes/3/cards', body: { title: 'Na terceira' } }]);
  await waitFor(() => expect(botaoNovo()).toHaveFocus());
});

it('CA-15: o diálogo de um cartão existente não tem o campo "Raia"', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Primeiro');
  expect(screen.queryByRole('combobox', { name: 'Raia' })).not.toBeInTheDocument();
});

it('CA-15: sem raias o botão fica desabilitado e "Crie uma raia primeiro" está na tela, ligado ao botão', async () => {
  mockApi({ lanes: [] });
  render(<KanbanBoard boardId={1} />);
  const botao = await screen.findByRole('button', { name: 'Novo cartão' });
  expect(botao).toBeDisabled();
  expect(screen.getByText('Crie uma raia primeiro')).toBeVisible();
  expect(botao).toHaveAccessibleDescription('Crie uma raia primeiro');
});

it('CA-15: com raias não há aviso "Crie uma raia primeiro" e o botão está habilitado', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  expect(await screen.findByRole('button', { name: 'Novo cartão' })).toBeEnabled();
  expect(screen.queryByText('Crie uma raia primeiro')).not.toBeInTheDocument();
});

it('CA-15: uma raia ainda não confirmada pelo servidor (id temporário) não é opção do campo "Raia"', async () => {
  mockApi(undefined, (method, url) => (method === 'POST' && url.endsWith('/lanes') ? pendente() : undefined));
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(screen.getByRole('button', { name: /Nova raia/ }));
  const campo = screen.getByRole('textbox', { name: 'Nome da nova raia' });
  fireEvent.change(campo, { target: { value: 'Temporária' } });
  fireEvent.submit(campo.closest('form')!);
  await screen.findByRole('region', { name: 'Temporária' });
  fireEvent.click(botaoNovo());
  expect(within(screen.getByRole('combobox', { name: 'Raia' })).getAllByRole('option').map((opcao) => opcao.textContent)).toEqual(['A fazer', 'Fazendo', 'Feito']);
});

it('CA-16: "Nova raia" abre o campo logo abaixo da barra, fora da faixa das raias', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  fireEvent.click(await screen.findByRole('button', { name: /Nova raia/ }));
  const campo = screen.getByRole('textbox', { name: 'Nome da nova raia' });
  const cabecalho = barra().parentElement!;
  expect(cabecalho.nextElementSibling).toContainElement(campo);
  expect(screen.getByRole('button', { name: 'Criar' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
  expect(document.querySelector('.kanban-board')).not.toContainElement(campo);
});
