import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { PAYMENT_REQUIRED_MESSAGE } from '@lista-tarefas/contracts';
import { render, renderEmLeitura } from '@/test-utils';
import { TodosPanel } from '../todos-panel';

// Quinta-feira, 01/01/2026.
const todo = (id: number, title: string, plannedDate = '2026-01-01', options: Partial<Todo> = {}): Todo => ({
  id, title, done: false, createdAt: `${plannedDate}T12:00:00.000Z`, plannedDate, priority: 'media', ...options,
});

type Escrita = { method: string; url: string };

const recusaDe402 = () => Response.json({ statusCode: 402, message: PAYMENT_REQUIRED_MESSAGE, error: 'Payment Required' }, { status: 402 });

/** Servidor de mentira: GET filtra por `from`/`to`; escrita responde `escrita()` (padrão: 402 do modo leitura). */
function api(records: Todo[], escrita: () => Response = recusaDe402) {
  const escritas: Escrita[] = [];
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (init?.method && init.method !== 'GET') {
      escritas.push({ method: init.method, url: url.pathname });
      return Promise.resolve(escrita());
    }
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    return Promise.resolve(Response.json(from && to ? records.filter((item) => item.plannedDate >= from && item.plannedDate <= to) : records));
  });
  vi.stubGlobal('fetch', fetchMock);
  return escritas;
}

async function settle() {
  await act(async () => {
    for (let index = 0; index < 6; index++) await Promise.resolve();
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 0, 1, 12));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('CA-2: em leitura o formulário, as caixas e os seletores das linhas ficam desabilitados e a lixeira não aparece', async () => {
  api([todo(1, 'Pagar a luz'), todo(2, 'Ligar para a Ana')]);
  renderEmLeitura(<TodosPanel includeOverdue />);
  await settle();

  expect(screen.getByLabelText('Nova tarefa')).toBeDisabled();
  expect(screen.getByLabelText('Data planejada')).toBeDisabled();
  expect(screen.getByLabelText('Importância')).toBeDisabled();
  expect(screen.getByRole('button', { name: /Adicionar/ })).toBeDisabled();
  expect(screen.getByRole('checkbox', { name: 'Pagar a luz' })).toBeDisabled();
  expect(screen.getByRole('combobox', { name: 'Importância de Pagar a luz' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Excluir Pagar a luz' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Excluir Ligar para a Ana' })).not.toBeInTheDocument();
});

it('CA-2: em leitura os detalhes mostram a descrição sem "Editar" nem exclusão', async () => {
  api([todo(1, 'Pagar a luz', '2026-01-01', { description: 'Vence dia 10' })]);
  renderEmLeitura(<TodosPanel includeOverdue />);
  await settle();

  fireEvent.click(screen.getByRole('button', { name: /Detalhes de Pagar a luz/ }));
  const detalhes = screen.getByRole('region', { name: /Detalhes de Pagar a luz/ });
  expect(within(detalhes).getByText('Vence dia 10')).toBeInTheDocument();
  expect(within(detalhes).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  expect(within(detalhes).queryByRole('button', { name: /Excluir/ })).not.toBeInTheDocument();
});

it('CA-2: em leitura a linha não se arrasta e o dia, a visão e a busca continuam funcionando', async () => {
  const escritas = api([todo(1, 'Pagar a luz'), todo(2, 'Dia seguinte', '2026-01-02'), todo(3, 'Fim de semana', '2026-01-03')]);
  const { container } = renderEmLeitura(<TodosPanel includeOverdue />);
  await settle();

  const item = screen.getByText('Pagar a luz', { selector: 'li' });
  expect(item).not.toHaveAttribute('data-draggable');
  fireEvent.pointerDown(item, { pointerId: 1, button: 0, clientX: 20, clientY: 20, pointerType: 'mouse' });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 60, clientY: 50, pointerType: 'mouse' });
  expect(container.querySelector('.todo-drag-chip')).toBeNull();
  fireEvent.pointerUp(window, { pointerId: 1, clientX: 60, clientY: 50, pointerType: 'mouse' });
  expect(escritas).toEqual([]);

  fireEvent.click(screen.getByRole('button', { name: 'Semana' }));
  expect(await screen.findByText('Dia seguinte')).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Dia seguinte' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Dia' }));
  expect(await screen.findByLabelText('Nova tarefa')).toBeDisabled();
  const busca = screen.getByPlaceholderText('Buscar tarefas');
  expect(busca).toBeEnabled();
  fireEvent.change(busca, { target: { value: 'luz' } });
  expect(busca).toHaveValue('luz');
});

it('CA-2: fora do modo leitura os mesmos controles seguem habilitados e a lixeira aparece', async () => {
  api([todo(1, 'Pagar a luz')]);
  render(<TodosPanel includeOverdue />);
  await settle();

  expect(screen.getByLabelText('Nova tarefa')).toBeEnabled();
  expect(screen.getByRole('checkbox', { name: 'Pagar a luz' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Excluir Pagar a luz' })).toBeInTheDocument();
});

it('CA-5: o 402 ao marcar desfaz a mudança e mostra "Assine para voltar a editar", não o erro genérico', async () => {
  api([todo(1, 'Pagar a luz')]);
  render(<TodosPanel includeOverdue />);
  await settle();

  const caixa = screen.getByRole('checkbox', { name: 'Pagar a luz' });
  fireEvent.click(caixa);
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_REQUIRED_MESSAGE));
  expect(screen.getByRole('alert')).not.toHaveTextContent('Não foi possível');
  expect(caixa).not.toBeChecked();
});

it('CA-5: o 402 ao adicionar mostra a mensagem do servidor e não cria a tarefa', async () => {
  const escritas = api([]);
  render(<TodosPanel includeOverdue />);
  await settle();

  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Comprar pão' } });
  fireEvent.click(screen.getByRole('button', { name: /Adicionar/ }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_REQUIRED_MESSAGE));
  expect(escritas).toEqual([{ method: 'POST', url: '/api/todos' }]);
  expect(screen.queryByText('Comprar pão', { selector: 'li' })).not.toBeInTheDocument();
});

it('CA-5: o 402 ao mudar a importância e ao excluir desfaz e mostra a mensagem do servidor', async () => {
  api([todo(1, 'Pagar a luz')]);
  render(<TodosPanel includeOverdue />);
  await settle();

  const importancia = screen.getByRole('combobox', { name: 'Importância de Pagar a luz' });
  fireEvent.change(importancia, { target: { value: 'alta' } });
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_REQUIRED_MESSAGE));
  expect(importancia).toHaveDisplayValue('Média');

  fireEvent.click(screen.getByRole('button', { name: 'Excluir Pagar a luz' }));
  fireEvent.click(within(screen.getByRole('alertdialog', { name: 'Excluir esta tarefa?' })).getByRole('button', { name: 'Excluir' }));
  await waitFor(() => expect(screen.getAllByRole('alert').some((alerta) => alerta.textContent?.includes(PAYMENT_REQUIRED_MESSAGE))).toBe(true));
  expect(screen.getByRole('checkbox', { name: 'Pagar a luz' })).toBeInTheDocument();
});
