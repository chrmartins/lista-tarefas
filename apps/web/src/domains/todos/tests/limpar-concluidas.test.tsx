import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { botaoFiltro, render, renderEmLeitura } from '@/test-utils';
import { TodosPanel } from '../todos-panel';

// Quinta-feira, 01/01/2026.
const todo = (id: number, title: string, done = false, plannedDate = '2026-01-01'): Todo => ({
  id, title, done, createdAt: `${plannedDate}T12:00:00.000Z`, plannedDate, priority: 'media',
});

type Limpeza = (ids: number[], records: Todo[]) => Response | Promise<Response>;

/** Servidor de mentira: GET filtra por `from`/`to`, a busca responde vazia e `limpar` trata o POST em lote. */
function api(records: Todo[], limpar?: Limpeza) {
  const pedidos: number[][] = [];
  const padrao: Limpeza = (ids, lista) => {
    const removed = lista.filter((item) => ids.includes(item.id) && item.done);
    for (const item of removed) lista.splice(lista.indexOf(item), 1);
    return Response.json({ removed });
  };
  vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (url.pathname === '/api/todos/clear-completed') {
      const { ids } = JSON.parse(init!.body as string) as { ids: number[] };
      pedidos.push(ids);
      return Promise.resolve((limpar ?? padrao)(ids, records));
    }
    if (url.pathname === '/api/todos/search') return Promise.resolve(Response.json({ items: [], total: 0 }));
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    return Promise.resolve(Response.json(from && to ? records.filter((item) => item.plannedDate >= from && item.plannedDate <= to) : records));
  }));
  return pedidos;
}

async function settle() {
  await act(async () => {
    for (let index = 0; index < 6; index++) await Promise.resolve();
  });
}

const botao = () => screen.getByRole('button', { name: 'Limpar concluídas' });
const semBotao = () => expect(screen.queryByRole('button', { name: 'Limpar concluídas' })).not.toBeInTheDocument();

async function abrirPainel(records: Todo[], limpar?: Limpeza) {
  const pedidos = api(records, limpar);
  render(<TodosPanel includeOverdue />);
  await screen.findByRole('checkbox', { name: records[0]!.title });
  return pedidos;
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

it('CA-5: sem concluídas o botão não existe', async () => {
  api([]);
  render(<TodosPanel includeOverdue />);
  expect(await screen.findByText('Nenhuma tarefa ainda')).toBeInTheDocument();
  semBotao();
  cleanup();

  await abrirPainel([todo(1, 'Pendente A'), todo(2, 'Pendente B')]);
  semBotao();
});

it('CA-6: aparece só quando há concluída à vista', async () => {
  await abrirPainel([todo(1, 'Feita', true), todo(2, 'Aberta')]);
  expect(botao()).toBeEnabled();

  fireEvent.click(screen.getByRole('button', { name: /^Semana$/ }));
  await settle();
  expect(botao()).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /^Dia$/ }));
  await settle();
  fireEvent.click(botaoFiltro('Pendentes'));
  await settle();
  semBotao();
  fireEvent.click(botaoFiltro('Concluídas'));
  await settle();
  expect(botao()).toBeInTheDocument();
  fireEvent.click(botaoFiltro('Todas'));

  fireEvent.click(screen.getByRole('button', { name: /^Mês$/ }));
  await settle();
  semBotao();
  fireEvent.click(screen.getByRole('button', { name: /^Dia$/ }));
  await settle();
  expect(botao()).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText('Buscar tarefas'), { target: { value: 'feita' } });
  await settle();
  semBotao();
});

it('CA-7: confirma antes de apagar e cancela sem pedido', async () => {
  const pedidos = await abrirPainel([todo(1, 'Feita A', true), todo(2, 'Feita B', true), todo(3, 'Aberta')]);

  fireEvent.click(botao());
  const confirmacao = screen.getByRole('alertdialog');
  expect(within(confirmacao).getByText('Limpar 2 tarefas concluídas?')).toBeInTheDocument();
  await waitFor(() => expect(within(confirmacao).getByRole('button', { name: 'Cancelar' })).toHaveFocus());

  fireEvent.click(within(confirmacao).getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await waitFor(() => expect(botao()).toHaveFocus());

  fireEvent.click(botao());
  fireEvent.keyDown(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }), { key: 'Escape' });
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await waitFor(() => expect(botao()).toHaveFocus());
  expect(pedidos).toEqual([]);
  expect(screen.getByRole('checkbox', { name: 'Feita A' })).toBeInTheDocument();
});

it('CA-8: limpa as concluídas e avisa quantas saíram', async () => {
  // A 4 é concluída de outro dia: não está à vista, então não vai no pedido.
  const pedidos = await abrirPainel([todo(1, 'Feita A', true), todo(2, 'Feita B', true), todo(3, 'Aberta'), todo(4, 'Feita amanhã', true, '2026-01-02')]);
  const faixa = await screen.findByRole('group', { name: 'Faixa de dias' });
  await waitFor(() => expect(within(faixa).getByRole('button', { name: /: 3 tarefas/ })).toBeInTheDocument());

  fireEvent.click(botao());
  fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));

  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2 tarefas concluídas removidas.'));
  expect(pedidos).toEqual([[1, 2]]);
  expect(screen.queryByRole('checkbox', { name: 'Feita A' })).not.toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Feita B' })).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Aberta' })).toBeInTheDocument();
  semBotao();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Nova tarefa')).toHaveFocus();
  await waitFor(() => expect(within(faixa).getByRole('button', { name: /quinta-feira, 01\/01\/2026: 1 tarefa$/ })).toBeInTheDocument());

  cleanup();
  await abrirPainel([todo(1, 'Única feita', true), todo(2, 'Aberta')]);
  fireEvent.click(botao());
  expect(screen.getByText('Limpar 1 tarefa concluída?')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('1 tarefa concluída removida.'));
  expect(screen.queryByRole('checkbox', { name: 'Única feita' })).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Aberta' })).toBeInTheDocument();
});

it('CA-9: confirmar duas vezes faz um pedido só', async () => {
  let liberar!: () => void;
  const porta = new Promise<void>((resolve) => { liberar = resolve; });
  const pedidos = await abrirPainel([todo(1, 'Feita', true)], async (ids, lista) => {
    await porta;
    lista.length = 0;
    return Response.json({ removed: ids.map((id) => todo(id, 'Feita', true)) });
  });

  fireEvent.click(botao());
  const confirmar = screen.getByRole('button', { name: 'Limpar' });
  fireEvent.click(confirmar);
  fireEvent.click(confirmar);

  const limpando = await screen.findByRole('button', { name: 'Limpando…' });
  expect(limpando).toBeDisabled();
  expect(pedidos).toHaveLength(1);
  liberar();
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('1 tarefa concluída removida.'));
  expect(pedidos).toHaveLength(1);
});

it('CA-10: falha ao limpar mantém as tarefas e permite tentar de novo', async () => {
  let chamada = 0;
  const pedidos = await abrirPainel([todo(1, 'Feita A', true), todo(2, 'Feita B', true)], (ids, lista) => {
    if (++chamada === 1) return new Response(null, { status: 500 });
    if (chamada === 2) return Response.error();
    lista.length = 0;
    return Response.json({ removed: ids.map((id) => todo(id, 'x', true)) });
  });

  fireEvent.click(botao());
  fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
  await waitFor(() => expect(within(screen.getByRole('alertdialog')).getByRole('alert')).toHaveTextContent('Não foi possível limpar as tarefas concluídas.'));
  expect(screen.getByRole('checkbox', { name: 'Feita A', hidden: true })).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Feita B', hidden: true })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Limpar' })).toBeEnabled();

  // Segunda tentativa: a rede cai (a falha anterior não trava o botão).
  fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
  await waitFor(() => expect(pedidos).toHaveLength(2));
  await waitFor(() => expect(within(screen.getByRole('alertdialog')).getByRole('alert')).toHaveTextContent('Não foi possível limpar'));
  expect(screen.getByRole('checkbox', { name: 'Feita A', hidden: true })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2 tarefas concluídas removidas.'));
  expect(pedidos).toEqual([[1, 2], [1, 2], [1, 2]]);
  expect(screen.queryByRole('checkbox', { name: 'Feita A' })).not.toBeInTheDocument();
});

it('CA-11: sem botão carregando nem com erro de carga', async () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)));
  render(<TodosPanel includeOverdue />);
  await settle();
  semBotao();
  cleanup();

  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 404 }))));
  render(<TodosPanel includeOverdue />);
  expect(await screen.findByText('Não foi possível carregar as tarefas.')).toBeInTheDocument();
  semBotao();
  cleanup();

  // O dia já chegou com uma concluída, mas a lista de atrasadas ainda carrega: a lista parcial não aparece, nem o botão.
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    const url = new URL(input, 'http://localhost');
    return url.searchParams.get('from') ? Promise.resolve(Response.json([todo(1, 'Feita', true)])) : new Promise<Response>(() => undefined);
  }));
  render(<TodosPanel includeOverdue />);
  await settle();
  expect(screen.queryByRole('checkbox', { name: 'Feita' })).not.toBeInTheDocument();
  semBotao();
});

it('CA-12: em leitura o botão fica desabilitado', async () => {
  const pedidos = api([todo(1, 'Feita', true), todo(2, 'Aberta')]);
  renderEmLeitura(<TodosPanel includeOverdue />);
  await screen.findByRole('checkbox', { name: 'Feita' });

  expect(botao()).toBeDisabled();
  fireEvent.click(botao());
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(pedidos).toEqual([]);
});
