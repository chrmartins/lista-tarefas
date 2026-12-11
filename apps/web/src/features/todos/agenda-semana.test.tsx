import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { botaoFiltro, campoImportancia, render } from '../../test-utils';
import { TodosPanel } from './todos-panel';

function todo(id: number, title: string, plannedDate: string, options: Partial<Todo> = {}): Todo {
  return {
    id,
    title,
    done: false,
    createdAt: `${plannedDate}T12:00:00.000Z`,
    plannedDate,
    priority: 'media',
    ...options,
  };
}

function api(records: Todo[], failedPatchIds = new Set<number>()) {
  return vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (init?.method === 'PATCH') {
      const id = Number(url.pathname.split('/').at(-1));
      if (failedPatchIds.has(id)) return Promise.resolve(new Response(null, { status: 400 }));
      const task = records.find((item) => item.id === id);
      if (!task) return Promise.resolve(new Response(null, { status: 404 }));
      Object.assign(task, JSON.parse(init.body as string) as Partial<Todo>);
      return Promise.resolve(Response.json(task));
    }

    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    if (!from || !to) return Promise.resolve(Response.json(records));
    return Promise.resolve(Response.json(records.filter((item) => item.plannedDate >= from && item.plannedDate <= to)));
  });
}

async function settle() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

async function openWeek() {
  fireEvent.click(screen.getByRole('button', { name: /^Semana$/ }));
  await settle();
}

function setClock(value: string) {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(value));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('CA-1: mostra segunda a domingo, consulta o intervalo inclusivo e navega na virada de ano', async () => {
  setClock('2026-01-01T12:00:00');
  const records = [
    todo(1, 'Último dia do ano', '2025-12-31'),
    todo(2, 'Primeiro dia do ano', '2026-01-01'),
    todo(3, 'Segunda seguinte', '2026-01-05'),
  ];
  const fetchMock = api(records);
  vi.stubGlobal('fetch', fetchMock);
  const { container } = render(<TodosPanel includeOverdue />);
  await openWeek();

  const dates = () => [...container.querySelectorAll('.week-day time')].map((time) => time.getAttribute('datetime'));
  expect(dates()).toEqual([
    '2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04',
  ]);
  expect(container.querySelectorAll('.week-day')).toHaveLength(7);
  expect(within(screen.getByRole('region', { name: 'quarta-feira, 31/12/2025' }))
    .getByRole('checkbox', { name: 'Último dia do ano' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/todos?from=2025-12-29&to=2026-01-04', expect.anything());

  fireEvent.click(screen.getByRole('button', { name: 'Próxima semana' }));
  await settle();
  expect(dates()).toEqual([
    '2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09', '2026-01-10', '2026-01-11',
  ]);
  expect(within(screen.getByRole('region', { name: 'segunda-feira, 05/01/2026' }))
    .getByRole('checkbox', { name: 'Segunda seguinte' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/todos?from=2026-01-05&to=2026-01-11', expect.anything());
});

it('CA-2: combina filtros e mantém prioridade e criação ordenadas dentro de cada dia', async () => {
  setClock('2026-03-05T12:00:00');
  const records = [
    todo(1, 'Média', '2026-03-05', { priority: 'media', createdAt: '2026-03-05T09:00:00.000Z' }),
    todo(2, 'Alta recente', '2026-03-05', { priority: 'alta', createdAt: '2026-03-05T11:00:00.000Z' }),
    todo(3, 'Alta antiga', '2026-03-05', { priority: 'alta', createdAt: '2026-03-05T08:00:00.000Z' }),
    todo(4, 'Baixa concluída', '2026-03-05', { priority: 'baixa', done: true }),
  ];
  vi.stubGlobal('fetch', api(records));
  render(<TodosPanel includeOverdue />);
  await openWeek();

  const today = within(screen.getByRole('region', { name: 'quinta-feira, 05/03/2026' }));
  const titles = () => today.getAllByRole('checkbox').map((checkbox) => checkbox.getAttribute('aria-label'));
  expect(titles()).toEqual(['Alta antiga', 'Alta recente', 'Média', 'Baixa concluída']);

  fireEvent.click(botaoFiltro('Pendentes'));
  fireEvent.change(campoImportancia(), { target: { value: 'alta' } });
  expect(titles()).toEqual(['Alta antiga', 'Alta recente']);

  fireEvent.click(botaoFiltro('Concluídas'));
  fireEvent.change(campoImportancia(), { target: { value: 'alta' } });
  expect(screen.getByText('Nenhuma tarefa corresponde ao filtro')).toBeInTheDocument();
  expect(today.queryAllByRole('checkbox')).toHaveLength(0);
});

it('CA-3: projeta somente pendências na semana atual e preserva a coluna de origem', async () => {
  setClock('2026-03-05T12:00:00');
  const withinWeek = todo(1, 'Atrasada desta semana', '2026-03-04');
  const beforeWeek = todo(2, 'Atrasada da semana anterior', '2026-03-01');
  const records = [withinWeek, beforeWeek, todo(3, 'Hoje', '2026-03-05')];
  vi.stubGlobal('fetch', api(records));
  render(<TodosPanel includeOverdue />);
  await openWeek();

  const today = within(screen.getByRole('region', { name: 'quinta-feira, 05/03/2026' }));
  const source = within(screen.getByRole('region', { name: 'quarta-feira, 04/03/2026' }));
  expect(today.getByRole('checkbox', { name: withinWeek.title })).toBeInTheDocument();
  expect(screen.getAllByRole('checkbox', { name: withinWeek.title })).toHaveLength(2);
  expect(today.getByText('Atrasada desde 04/03/2026')).toBeInTheDocument();
  expect(source.queryByText(/^Atrasada desde/)).not.toBeInTheDocument();
  expect(today.getByRole('checkbox', { name: beforeWeek.title })).toBeInTheDocument();
  expect(screen.getAllByRole('checkbox', { name: beforeWeek.title })).toHaveLength(1);
  expect(today.getByText('Atrasada desde 01/03/2026')).toBeInTheDocument();
  expect(fetchMockUrlCalls()).toContain('/api/todos');

  fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }));
  await settle();
  const previous = within(screen.getByRole('region', { name: 'domingo, 01/03/2026' }));
  expect(previous.getByRole('checkbox', { name: beforeWeek.title })).toBeInTheDocument();
  expect(previous.queryByText(/^Atrasada desde/)).not.toBeInTheDocument();
  expect(screen.getAllByRole('checkbox', { name: beforeWeek.title })).toHaveLength(1);
});

function fetchMockUrlCalls(): string[] {
  const mocked = vi.mocked(fetch);
  return mocked.mock.calls.map(([input]) => {
    if (typeof input === 'string') return input;
    if (input instanceof URL) return input.href;
    return input.url;
  });
}

it('CA-4: confirma conclusão nas origens, remove projeções e mantém pendências após falha', async () => {
  setClock('2026-03-05T12:00:00');
  const inside = todo(1, 'Origem desta semana', '2026-03-04');
  const outside = todo(2, 'Origem fora da semana', '2026-03-01');
  const rejected = todo(3, 'Falha ao concluir', '2026-03-02');
  const records = [inside, outside, rejected];
  vi.stubGlobal('fetch', api(records, new Set([3])));
  render(<TodosPanel includeOverdue />);
  await openWeek();

  const today = within(screen.getByRole('region', { name: 'quinta-feira, 05/03/2026' }));
  fireEvent.click(today.getByRole('checkbox', { name: inside.title }));
  await settle();
  expect(today.queryByRole('checkbox', { name: inside.title })).not.toBeInTheDocument();
  const originInside = within(screen.getByRole('region', { name: 'quarta-feira, 04/03/2026' }));
  expect(originInside.getByRole('checkbox', { name: inside.title })).toBeChecked();

  fireEvent.click(today.getByRole('checkbox', { name: outside.title }));
  await settle();
  expect(screen.queryByRole('checkbox', { name: outside.title })).not.toBeInTheDocument();
  fireEvent.click(today.getByRole('checkbox', { name: rejected.title }));
  await settle();
  expect(today.getByRole('checkbox', { name: rejected.title })).not.toBeChecked();
  expect(today.getByText('Atrasada desde 02/03/2026')).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível atualizar a tarefa.');

  fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }));
  await settle();
  expect(within(screen.getByRole('region', { name: 'domingo, 01/03/2026' }))
    .getByRole('checkbox', { name: outside.title })).toBeChecked();
});

it.each(['intervalo', 'lista completa'] as const)(
  'CA-5: bloqueia dados parciais e expõe erro quando falha a consulta do %s',
  async (failingQuery) => {
    setClock('2026-03-05T12:00:00');
    const partial = todo(1, 'Resposta parcial', '2026-03-04');
    let rejectPending!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => { rejectPending = resolve; });
    const fetchMock = vi.fn((input: string) => {
      const url = new URL(input, 'http://localhost');
      const isWeek = url.searchParams.get('from') === '2026-03-02';
      if (isWeek && failingQuery === 'intervalo') return pending;
      if (!url.searchParams.has('from') && failingQuery === 'lista completa') return pending;
      if (isWeek) return Promise.resolve(Response.json([partial]));
      return Promise.resolve(Response.json([partial]));
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<TodosPanel includeOverdue />);
    fireEvent.click(screen.getByRole('button', { name: /^Semana$/ }));
    await settle();

    expect(screen.getByRole('status', { name: 'Carregando tarefas' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: partial.title })).not.toBeInTheDocument();
    await act(async () => rejectPending(new Response(null, { status: 400 })));
    await settle();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as tarefas.');
    expect(screen.queryByRole('checkbox', { name: partial.title })).not.toBeInTheDocument();
  },
);

it('CA-5: resposta tardia de outra semana não substitui o período aberto', async () => {
  setClock('2026-03-05T12:00:00');
  let resolveOld!: (response: Response) => void;
  const oldRequest = new Promise<Response>((resolve) => { resolveOld = resolve; });
  const newer = todo(2, 'Tarefa da semana seguinte', '2026-03-10');
  const stale = todo(1, 'Resposta antiga', '2026-03-04');
  const fetchMock = vi.fn((input: string) => {
    const url = new URL(input, 'http://localhost');
    if (url.searchParams.get('from') === '2026-03-02') return oldRequest;
    if (url.searchParams.get('from') === '2026-03-09') return Promise.resolve(Response.json([newer]));
    return Promise.resolve(Response.json([]));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel includeOverdue />);
  fireEvent.click(screen.getByRole('button', { name: /^Semana$/ }));
  await settle();
  fireEvent.click(screen.getByRole('button', { name: 'Próxima semana' }));
  await settle();
  expect(screen.getByRole('checkbox', { name: newer.title })).toBeInTheDocument();
  await act(async () => resolveOld(Response.json([stale])));
  await settle();
  expect(screen.getByRole('checkbox', { name: newer.title })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: stale.title })).not.toBeInTheDocument();
});

it('CA-7: reavalia a projeção na meia-noite de domingo para segunda sem alterar a data original', async () => {
  setClock('2026-03-08T23:59:30');
  const task = todo(1, 'Venceu no domingo', '2026-03-08');
  vi.stubGlobal('fetch', api([task]));
  render(<TodosPanel includeOverdue />);
  await openWeek();

  expect(within(screen.getByRole('region', { name: 'domingo, 08/03/2026' }))
    .getByRole('checkbox', { name: task.title })).toBeInTheDocument();
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  await settle();
  expect(screen.getByRole('navigation', { name: 'Navegação da semana' }).querySelector('time'))
    .toHaveAttribute('datetime', '2026-03-09');
  const monday = within(screen.getByRole('region', { name: 'segunda-feira, 09/03/2026' }));
  expect(monday.getByRole('checkbox', { name: task.title })).toBeInTheDocument();
  expect(monday.getByText('Atrasada desde 08/03/2026')).toBeInTheDocument();
  expect(task.plannedDate).toBe('2026-03-08');
});

it('CA-7: mantém a semana histórica escolhida manualmente ao cruzar a meia-noite', async () => {
  setClock('2026-03-08T23:59:30');
  vi.stubGlobal('fetch', api([]));
  render(<TodosPanel includeOverdue />);
  await openWeek();
  fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }));
  await settle();
  const navigation = screen.getByRole('navigation', { name: 'Navegação da semana' });
  expect(navigation.querySelector('time')).toHaveAttribute('datetime', '2026-02-23');

  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  await settle();
  expect(navigation.querySelector('time')).toHaveAttribute('datetime', '2026-02-23');
});
