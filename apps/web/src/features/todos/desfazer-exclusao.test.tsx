import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render, mudarDia } from '../../test-utils';
import { localDate } from './filter-store';
import { TodosPanel } from './todos-panel';

const today = () => localDate();
const RESTORE_ERROR = 'Não foi possível desfazer a exclusão. Tente novamente.';

function todo(id: number, title: string, options: Partial<Todo> = {}): Todo {
  return { id, title, done: false, createdAt: `2026-01-02T12:00:0${id}.000Z`, plannedDate: today(), priority: 'media', ...options };
}

type Restore = (id: number, attempt: number) => Promise<Response>;

/** API em memória com exclusão lógica: o DELETE esconde a tarefa e o restore a devolve. */
function api(records: Todo[], onRestore?: Restore) {
  const hidden = new Map<number, Todo>();
  let attempts = 0;
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    const id = Number(url.pathname.split('/').at(-1));
    if (init?.method === 'DELETE') {
      const index = records.findIndex((item) => item.id === id);
      hidden.set(id, records.splice(index, 1)[0]);
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    if (init?.method === 'POST' && url.pathname.endsWith('/restore')) {
      const restoredId = Number(url.pathname.split('/').at(-2));
      attempts += 1;
      if (onRestore) return onRestore(restoredId, attempts);
      const task = hidden.get(restoredId)!;
      hidden.delete(restoredId);
      records.push(task);
      records.sort((a, b) => a.id - b.id);
      return Promise.resolve(Response.json(task));
    }
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    return Promise.resolve(Response.json(from && to ? records.filter((item) => item.plannedDate >= from && item.plannedDate <= to) : records));
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, hidden };
}

const calls = (fetchMock: ReturnType<typeof api>['fetchMock'], method: string, suffix = '') =>
  fetchMock.mock.calls.filter(([url, init]) => init?.method === method && String(url).endsWith(suffix));
const restores = (fetchMock: ReturnType<typeof api>['fetchMock']) => calls(fetchMock, 'POST', '/restore');
const titles = () => screen.queryAllByRole('checkbox').map((box) => box.getAttribute('aria-label'));
const notice = () => screen.getByRole('status', { name: '' });
const desfazer = () => screen.getByRole('button', { name: 'Desfazer' });

async function excluir(titulo: string) {
  fireEvent.click(await screen.findByRole('button', { name: `Excluir ${titulo}` }));
  fireEvent.click(within(screen.getByRole('alertdialog', { name: 'Excluir esta tarefa?' })).getByRole('button', { name: 'Excluir' }));
  await waitFor(() => expect(screen.queryByRole('checkbox', { name: titulo })).not.toBeInTheDocument());
  // Efeitos pendentes (o relógio do aviso) precisam ter rodado antes de o teste avançar o tempo.
  await act(async () => {});
}

/** Relógio falso só para timeouts; o tempo real continua correndo para o waitFor e o react-query. */
function fakeClock() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
}
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('CA-7: excluir mostra o aviso com Desfazer, sem toast nem alertdialog; a segunda exclusão substitui o aviso', async () => {
  const { fetchMock } = api([todo(1, 'Primeira'), todo(2, 'Segunda')]);
  render(<TodosPanel />);
  await excluir('Primeira');
  expect(notice()).toHaveTextContent('Tarefa excluída.');
  expect(within(notice()).getByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

  await excluir('Segunda');
  expect(screen.getAllByRole('button', { name: 'Desfazer' })).toHaveLength(1);
  fireEvent.click(desfazer());
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Segunda' })).toBeInTheDocument());
  expect(restores(fetchMock).map(([url]) => url)).toEqual(['/api/todos/2/restore']);
  expect(screen.queryByRole('checkbox', { name: 'Primeira' })).not.toBeInTheDocument();
});

it('CA-7: durante o POST o botão fica desabilitado e o duplo clique envia um só restore', async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const original = todo(1, 'Alvo');
  const { fetchMock } = api([original], async () => {
    await gate;
    return Response.json(original);
  });
  render(<TodosPanel />);
  await excluir('Alvo');
  const botao = desfazer();
  fireEvent.click(botao);
  fireEvent.click(botao);
  await waitFor(() => expect(botao).toBeDisabled());
  expect(restores(fetchMock)).toHaveLength(1);
  release();
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Alvo' })).toBeInTheDocument());
  expect(restores(fetchMock)).toHaveLength(1);
});

it('CA-8: Desfazer envia um POST, a tarefa volta à mesma posição, o aviso vira "Tarefa restaurada." e o foco vai ao checkbox', async () => {
  const { fetchMock } = api([todo(1, 'Alvo', { priority: 'alta' }), todo(2, 'Meio'), todo(3, 'Fim')]);
  render(<TodosPanel includeOverdue />);
  const faixa = await screen.findByRole('group', { name: 'Faixa de dias' });
  await waitFor(() => expect(within(faixa).getByRole('button', { name: /: 3 tarefas/ })).toBeInTheDocument());
  const antes = titles();
  await excluir('Alvo');
  await waitFor(() => expect(within(faixa).getByRole('button', { name: /: 2 tarefas/ })).toBeInTheDocument());
  fireEvent.click(desfazer());
  await waitFor(() => expect(notice()).toHaveTextContent('Tarefa restaurada.'));
  expect(restores(fetchMock)).toHaveLength(1);
  expect(within(notice()).queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
  expect(titles()).toEqual(antes);
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Alvo' })).toHaveFocus());
  expect(within(faixa).getByRole('button', { name: /: 3 tarefas/ })).toBeInTheDocument();
});

it('CA-8: a tarefa atrasada volta às atrasadas e, com outro dia aberto, o foco vai a "Nova tarefa"', async () => {
  const { fetchMock } = api([todo(1, 'Hoje'), todo(2, 'Velha', { plannedDate: '2020-01-01' })]);
  render(<TodosPanel includeOverdue />);
  await excluir('Velha');
  fireEvent.click(desfazer());
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Velha' })).toBeInTheDocument());
  expect(restores(fetchMock)).toHaveLength(1);
  expect(screen.getByRole('checkbox', { name: 'Hoje' })).toBeInTheDocument();
  expect(screen.getByLabelText('Nova tarefa')).toHaveFocus();
});

it('CA-9: trocar de dia e de visão mantém o aviso; ao desfazer a tarefa volta em Dia, Semana e Mês e não duplica', async () => {
  const { fetchMock } = api([todo(1, 'Alvo'), todo(2, 'Outra')]);
  render(<TodosPanel />);
  await excluir('Alvo');
  mudarDia(1);
  expect(await screen.findByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
  mudarDia(-1);
  fireEvent.click(screen.getByRole('button', { name: 'Semana', exact: true } as never));
  await screen.findByRole('list', { name: /^Tarefas de/ });
  expect(desfazer()).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Alvo' })).not.toBeInTheDocument();

  fireEvent.click(desfazer());
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Alvo' })).toBeInTheDocument());
  expect(screen.getAllByRole('checkbox', { name: 'Alvo' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Dia', exact: true } as never));
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Alvo' })).toBeInTheDocument());
  expect(screen.getAllByRole('checkbox', { name: 'Alvo' })).toHaveLength(1);
  expect(restores(fetchMock)).toHaveLength(1);
});

it('CA-9: remontar o painel (como recarregar a página) não mostra aviso nem Desfazer', async () => {
  api([todo(1, 'Alvo')]);
  const first = render(<TodosPanel />);
  await excluir('Alvo');
  expect(desfazer()).toBeInTheDocument();
  first.unmount();
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
  expect(screen.queryByText('Tarefa excluída.')).not.toBeInTheDocument();
});

it('CA-10: o aviso some em 8 s sem hover nem foco', async () => {
  fakeClock();
  api([todo(1, 'Alvo')]);
  render(<TodosPanel />);
  await excluir('Alvo');
  advance(7000);
  expect(notice()).toBeInTheDocument();
  advance(2000);
  expect(screen.queryByText('Tarefa excluída.')).not.toBeInTheDocument();
});

it('CA-10: com o ponteiro dentro ele continua além dos 8 s e, ao sair, recomeça com 8 s inteiros', async () => {
  fakeClock();
  api([todo(1, 'Alvo')]);
  render(<TodosPanel />);
  await excluir('Alvo');
  advance(5000);
  fireEvent.mouseEnter(notice());
  advance(20_000);
  expect(notice()).toBeInTheDocument();
  fireEvent.mouseLeave(notice());
  advance(7000);
  expect(notice()).toBeInTheDocument();
  advance(2000);
  expect(screen.queryByText('Tarefa excluída.')).not.toBeInTheDocument();
});

it('CA-10: com o foco dentro ele continua à vista e, ao tirar o foco, recomeça com 8 s inteiros', async () => {
  fakeClock();
  api([todo(1, 'Alvo')]);
  render(<TodosPanel />);
  await excluir('Alvo');
  act(() => desfazer().focus());
  advance(20_000);
  expect(notice()).toBeInTheDocument();
  act(() => desfazer().blur());
  advance(7000);
  expect(notice()).toBeInTheDocument();
  advance(2000);
  expect(screen.queryByText('Tarefa excluída.')).not.toBeInTheDocument();
});

it('CA-10: passados 50 s desde a exclusão o aviso some mesmo com o ponteiro dentro', async () => {
  fakeClock();
  api([todo(1, 'Alvo')]);
  render(<TodosPanel />);
  await excluir('Alvo');
  fireEvent.mouseEnter(notice());
  advance(45_000);
  expect(notice()).toBeInTheDocument();
  advance(6000);
  expect(screen.queryByText('Tarefa excluída.')).not.toBeInTheDocument();
});

it('CA-10: "Tarefa restaurada." também some depois de 8 s', async () => {
  fakeClock();
  api([todo(1, 'Alvo')]);
  render(<TodosPanel />);
  await excluir('Alvo');
  fireEvent.click(desfazer());
  await waitFor(() => expect(notice()).toHaveTextContent('Tarefa restaurada.'));
  advance(7000);
  expect(notice()).toBeInTheDocument();
  advance(2000);
  expect(screen.queryByText('Tarefa restaurada.')).not.toBeInTheDocument();
});

it.each([
  ['a rede cai', () => Promise.reject(new TypeError('Failed to fetch'))],
  ['a API responde 500', () => Promise.resolve(Response.json({ message: 'erro interno' }, { status: 500 }))],
])('CA-11: quando %s o alerta aparece, o botão é mantido e uma nova tentativa envia outro POST', async (_nome, falha) => {
  const original = todo(1, 'Alvo');
  const { fetchMock } = api([original], (_id, attempt) => (attempt === 1 ? falha() : Promise.resolve(Response.json(original))));
  render(<TodosPanel />);
  await excluir('Alvo');
  fireEvent.click(desfazer());
  const alerta = await screen.findByRole('alert', { name: '' });
  expect(alerta).toHaveTextContent(RESTORE_ERROR);
  expect(notice()).toContainElement(alerta);
  expect(desfazer()).toBeEnabled();
  expect(screen.queryByRole('checkbox', { name: 'Alvo' })).not.toBeInTheDocument();

  fireEvent.click(desfazer());
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Alvo' })).toBeInTheDocument());
  expect(restores(fetchMock)).toHaveLength(2);
});

it('CA-11: 410 mostra a mensagem do servidor num alerta, encerra o aviso e a tarefa continua fora da lista', async () => {
  const { fetchMock } = api([todo(1, 'Alvo'), todo(2, 'Outra')], () =>
    Promise.resolve(Response.json({ statusCode: 410, message: 'O prazo para desfazer a exclusão acabou.' }, { status: 410 })));
  render(<TodosPanel />);
  await excluir('Alvo');
  fireEvent.click(desfazer());
  const alerta = await screen.findByRole('alert', { name: '' });
  expect(alerta).toHaveTextContent('O prazo para desfazer a exclusão acabou.');
  expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
  expect(screen.queryByText('Tarefa excluída.')).not.toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Alvo' })).not.toBeInTheDocument();
  expect(restores(fetchMock)).toHaveLength(1);
});

it('CA-9: restore com o GET do Mês em voo e atrasado não perde nem duplica a tarefa em Dia, Semana e atrasadas', async () => {
  const records = [todo(1, 'Alvo'), todo(2, 'Outra'), todo(3, 'Velha', { plannedDate: '2020-01-01' })];
  const { fetchMock } = api(records);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const inner = fetchMock.getMockImplementation()!;
  let gated = false;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const params = new URL(url, 'http://localhost').searchParams;
    const from = params.get('from');
    if (!init?.method && from && from !== params.get('to') && !gated && screen.queryByRole('button', { name: 'Desfazer' })) {
      gated = true;
      // Resposta calculada agora (sem a tarefa excluída) e entregue só depois do restore.
      const stale = await inner(url, init);
      await gate;
      return stale;
    }
    return inner(url, init);
  }));
  render(<TodosPanel includeOverdue />);
  await screen.findByRole('checkbox', { name: 'Alvo' });
  await excluir('Alvo');
  fireEvent.click(screen.getByRole('button', { name: 'Mês', exact: true } as never));
  await waitFor(() => expect(gated).toBe(true));
  fireEvent.click(desfazer());
  await waitFor(() => expect(notice()).toHaveTextContent('Tarefa restaurada.'));
  release();
  await act(async () => { await gate; });
  fireEvent.click(screen.getByRole('button', { name: 'Semana', exact: true } as never));
  await waitFor(() => expect(screen.getAllByRole('checkbox', { name: 'Alvo' })).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Dia', exact: true } as never));
  await waitFor(() => expect(screen.getAllByRole('checkbox', { name: 'Alvo' })).toHaveLength(1));
  expect(screen.getAllByRole('checkbox', { name: 'Outra' })).toHaveLength(1);
  expect(screen.getAllByRole('checkbox', { name: 'Velha' })).toHaveLength(1);
});

it('CA-9: com o Mês já carregado, depois de excluir e desfazer, abrir o Mês mostra a tarefa restaurada uma única vez', async () => {
  const { fetchMock } = api([todo(1, 'Alvo'), todo(2, 'Outra')]);
  render(<TodosPanel />);
  await screen.findByRole('checkbox', { name: 'Alvo' });
  const [year, month, day] = today().split('-');
  const hoje = () => screen.getByRole('button', { name: new RegExp(`^${day}/${month}/${year}: \\d+ tarefas?`) });
  fireEvent.click(screen.getByRole('button', { name: 'Mês', exact: true } as never));
  await waitFor(() => expect(hoje()).toHaveAccessibleName(/: 2 tarefas/));
  fireEvent.click(screen.getByRole('button', { name: 'Dia', exact: true } as never));
  await excluir('Alvo');
  fireEvent.click(desfazer());
  await waitFor(() => expect(notice()).toHaveTextContent('Tarefa restaurada.'));
  const monthGets = () => fetchMock.mock.calls.filter(([url, init]) => !init?.method && /from=\d{4}-\d{2}-\d{2}&to=/.test(String(url))).length;
  const before = monthGets();

  fireEvent.click(screen.getByRole('button', { name: 'Mês', exact: true } as never));
  await waitFor(() => expect(hoje()).toHaveAccessibleName(/: 2 tarefas/));
  // Veio do cache atualizado pelo restore, sem GET novo: a tarefa aparece uma única vez (2, não 1 nem 3).
  expect(monthGets()).toBe(before);
  expect(restores(fetchMock)).toHaveLength(1);
});
