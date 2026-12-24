import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PAYMENT_REQUIRED_MESSAGE } from '@lista-tarefas/contracts';
import { render, renderEmLeitura } from '@/test-utils';
import { KanbanBoard, KanbanInicio, ProjectList } from '..';
import { abrirCartao, botaoNovo, campoDescricao, campoTitulo, mockApi, quadro, titulosDa, writes } from './cartoes-api';
import { arrastarEsoltar, linhaDe, simularLayout, xDaRaia, yEntre } from './arrasto-api';
import { projeto, servidorDeProjetos } from './projetos-api';

beforeEach(() => {
  simularLayout();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const pronto = () => screen.findByRole('region', { name: 'A fazer' });
const recusa402 = (method: string) => (method === 'GET' ? undefined : Promise.resolve(Response.json({ statusCode: 402, message: PAYMENT_REQUIRED_MESSAGE }, { status: 402 })));

it('CA-4: em leitura "Nova raia" e "Novo cartão" ficam desabilitados e nenhum ⋯, nem a lixeira do projeto, aparece', async () => {
  mockApi();
  renderEmLeitura(<KanbanBoard boardId={1} />);
  await pronto();

  expect(botaoNovo()).toBeDisabled();
  expect(screen.getByRole('button', { name: /Nova raia/ })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Ações do cartão' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Ações da raia' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Renomear projeto' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Excluir projeto' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Reforma' })).toBeInTheDocument();
});

it('CA-4: em leitura arrastar um cartão não o move nem faz pedido', async () => {
  const api = mockApi();
  renderEmLeitura(<KanbanBoard boardId={1} />);
  await pronto();

  expect(linhaDe('Primeiro')).not.toHaveAttribute('data-draggable');
  await arrastarEsoltar('Primeiro', xDaRaia(1), yEntre(1));
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(titulosDa('Fazendo')).toEqual(['Terceiro']);
  expect(writes(api)).toEqual([]);
});

it('CA-4: em leitura o cartão abre só para leitura: título e descrição travados, sem Salvar nem Excluir', async () => {
  const api = mockApi();
  renderEmLeitura(<KanbanBoard boardId={1} />);
  await pronto();

  const dialogo = await abrirCartao('Segundo');
  expect(campoTitulo()).toHaveValue('Segundo');
  expect(campoTitulo()).toHaveAttribute('readonly');
  expect(campoDescricao()).toHaveValue('com texto');
  expect(campoDescricao()).toHaveAttribute('readonly');
  expect(within(dialogo).queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument();
  expect(within(dialogo).queryByRole('button', { name: 'Excluir cartão' })).not.toBeInTheDocument();
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(writes(api)).toEqual([]);
});

it('CA-4: em leitura "+ Novo projeto" da lista fica desabilitado', async () => {
  servidorDeProjetos([projeto(1, 'Reforma')]);
  renderEmLeitura(<ProjectList />);
  fireEvent.click(await screen.findByRole('button', { name: 'Kanban' }));
  expect(await screen.findByRole('menuitem', { name: '+ Novo projeto' })).toHaveAttribute('aria-disabled', 'true');
});

it('CA-4: em leitura "Novo projeto" do estado vazio fica desabilitado', async () => {
  servidorDeProjetos([]);
  renderEmLeitura(<KanbanInicio />);
  await screen.findByText('Crie seu primeiro projeto');
  expect(screen.getByRole('button', { name: 'Novo projeto' })).toBeDisabled();
});

it('CA-4: fora do modo leitura os controles do quadro seguem à vista e habilitados', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await pronto();

  expect(botaoNovo()).toBeEnabled();
  expect(screen.getAllByRole('button', { name: 'Ações do cartão' }).length).toBeGreaterThan(0);
  expect(screen.getAllByRole('button', { name: 'Ações da raia' }).length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: 'Excluir projeto' })).toBeInTheDocument();
});

it('CA-5: o 402 ao salvar um cartão desfaz a mudança e o alerta traz "Assine para voltar a editar"', async () => {
  mockApi(quadro(), recusa402);
  render(<KanbanBoard boardId={1} />);
  await pronto();

  await abrirCartao('Primeiro');
  fireEvent.change(campoTitulo(), { target: { value: 'Primeiro mudado' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_REQUIRED_MESSAGE));
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
});

it('CA-5: o 402 ao criar um cartão e ao mover um cartão desfaz e mostra a mensagem do servidor', async () => {
  mockApi(quadro(), recusa402);
  render(<KanbanBoard boardId={1} />);
  await pronto();

  fireEvent.click(botaoNovo());
  fireEvent.change(campoTitulo(), { target: { value: 'Novo' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_REQUIRED_MESSAGE));
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);

  await arrastarEsoltar('Primeiro', xDaRaia(1), yEntre(1));
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']));
  expect(titulosDa('Fazendo')).toEqual(['Terceiro']);
  expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_REQUIRED_MESSAGE);
});
