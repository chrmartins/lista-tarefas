import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { useQuery } from '@tanstack/react-query';
import { render } from '../../test-utils';
import { localDate } from './filter-store';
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

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function flushUpdates() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

function KeepOriginObserved({ date }: { date: string }) {
  useQuery({
    queryKey: ['todos', date],
    enabled: false,
    queryFn: async ({ signal }) => (await fetch(`/api/todos?from=${date}&to=${date}`, { signal })).json(),
  });
  return null;
}

it('CA-1: projeta uma única vez sem mudar a data ou criar outra tarefa na API', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 5, 12));
  const origin = '2026-03-04';
  const records = [todo(11, 'Uma atrasada', origin)];
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method) throw new Error(`Escrita inesperada: ${init.method}`);
    const data = url.includes('?') ? records.filter((record) => url.includes(`from=${record.plannedDate}&to=${record.plannedDate}`)) : records;
    return Promise.resolve(Response.json(data));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel includeOverdue />);
  await flushUpdates();

  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(1);
  expect(within(items[0]).getByRole('checkbox', { name: records[0].title })).not.toBeChecked();
  expect(within(items[0]).getByText('Atrasada desde 04/03/2026')).toBeInTheDocument();
  const stored = await (await fetchMock('/api/todos')).json();
  expect(stored).toEqual([{ ...records[0], plannedDate: origin }]);
  expect(fetchMock.mock.calls.every(([, init]) => !init?.method)).toBe(true);
});

it('CA-2: não injeta atrasada em terceiro dia e a mostra sem marcador na origem', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 5, 12));
  const task = todo(12, 'Atrasada na origem', '2026-03-04');
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(
    url.includes('?') ? (url.includes('from=2026-03-04&to=2026-03-04') ? [task] : []) : [task],
  ))));
  render(<TodosPanel includeOverdue />);
  await flushUpdates();
  expect(screen.getByText('Atrasada desde 04/03/2026')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Próximo dia' }));
  await flushUpdates();
  expect(screen.getByRole('navigation', { name: 'Navegação do dia' }).querySelector('time'))
    .toHaveAttribute('datetime', '2026-03-06');
  expect(screen.queryByRole('checkbox', { name: task.title })).not.toBeInTheDocument();
  expect(screen.queryByText(/^Atrasada desde/)).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
  fireEvent.click(screen.getByRole('button', { name: 'Dia anterior' }));
  await flushUpdates();
  expect(screen.getByRole('navigation', { name: 'Navegação do dia' }).querySelector('time'))
    .toHaveAttribute('datetime', task.plannedDate);
  const item = screen.getByRole('checkbox', { name: task.title }).closest('li')!;
  expect(within(item).queryByText(/^Atrasada desde/)).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: task.title })).not.toBeChecked();
});

it('CA-3: GET antigo da origem em voo não desfaz PATCH confirmado; falha mantém a atrasada', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 5, 12));
  const origin = '2026-03-04';
  const confirmed = todo(21, 'Corrida confirmada', origin);
  const rejected = todo(22, 'Corrida recusada', origin);
  let resolveOrigin!: (response: Response) => void;
  const originRequest = new Promise<Response>((resolve) => { resolveOrigin = resolve; });
  let originSignal: AbortSignal | undefined;
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'PATCH') {
      return Promise.resolve(url.endsWith('/21')
        ? Response.json({ ...confirmed, done: true })
        : new Response(null, { status: 400 }));
    }
    if (url.includes(`from=${origin}&to=${origin}`)) {
      originSignal = init?.signal ?? undefined;
      return originRequest;
    }
    return Promise.resolve(Response.json(url.includes('?') ? [] : [confirmed, rejected]));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<><KeepOriginObserved date={origin} /><TodosPanel includeOverdue /></>);
  await flushUpdates();

  fireEvent.click(screen.getByRole('button', { name: 'Dia anterior' }));
  await flushUpdates();
  expect(fetchMock.mock.calls.filter(([url]) => url.includes(`from=${origin}&to=${origin}`))).toHaveLength(1);
  expect(screen.getByRole('status', { name: 'Carregando tarefas' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
  await flushUpdates();
  expect(originSignal?.aborted).toBe(false);

  fireEvent.click(screen.getByRole('checkbox', { name: confirmed.title }));
  await flushUpdates();
  expect(screen.queryByRole('checkbox', { name: confirmed.title })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox', { name: rejected.title }));
  await flushUpdates();
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível atualizar a tarefa.');
  expect(screen.getByRole('checkbox', { name: rejected.title })).not.toBeChecked();
  expect(screen.getAllByText('Atrasada desde 04/03/2026')).toHaveLength(1);
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH').map(([, init]) => init?.body))
    .toEqual([JSON.stringify({ done: true }), JSON.stringify({ done: true })]);

  await act(async () => resolveOrigin(Response.json([confirmed, rejected])));
  await flushUpdates();
  fireEvent.click(screen.getByRole('button', { name: 'Dia anterior' }));
  await flushUpdates();
  expect(screen.getByRole('checkbox', { name: confirmed.title })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: rejected.title })).not.toBeChecked();
  expect(screen.getByRole('navigation', { name: 'Navegação do dia' }).querySelector('time'))
    .toHaveAttribute('datetime', origin);
  expect(fetchMock.mock.calls.filter(([url]) => url.includes(`from=${origin}&to=${origin}`))).toHaveLength(1);
});

it('CA-3: conclusão confirmada remove a atrasada de hoje e preserva a data original; falha mantém a pendência', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 5, 12));
  const today = localDate();
  const origin = localDate(new Date(2026, 2, 4));
  const confirmed = todo(1, 'Atrasada confirmada', origin);
  const rejected = todo(2, 'Atrasada recusada', origin);
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'PATCH') {
      const { done } = JSON.parse(init.body as string) as { done: boolean };
      return Promise.resolve(url.endsWith('/1')
        ? Response.json({ ...confirmed, done })
        : new Response(null, { status: 400 }));
    }
    if (url.includes(`from=${origin}`)) return Promise.resolve(Response.json([{ ...confirmed, done: true }]));
    return Promise.resolve(Response.json(url.includes('?') ? [] : [confirmed, rejected]));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel includeOverdue />);

  await flushUpdates();
  const doneCheckbox = screen.getByRole('checkbox', { name: confirmed.title });
  fireEvent.click(doneCheckbox);
  await flushUpdates();
  expect(screen.queryByRole('checkbox', { name: confirmed.title })).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/todos/1', expect.objectContaining({
    method: 'PATCH',
    body: JSON.stringify({ done: true }),
  }));
  expect(fetchMock.mock.calls.some(([url, init]) => url.includes(`from=${origin}`) && !init?.method)).toBe(false);

  fireEvent.click(screen.getByRole('button', { name: 'Dia anterior' }));
  await flushUpdates();
  expect(screen.getByRole('checkbox', { name: confirmed.title })).toBeChecked();
  expect(fetchMock.mock.calls.some(([url]) => url.includes(`from=${origin}&to=${origin}`))).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
  await flushUpdates();
  const rejectedCheckbox = screen.getByRole('checkbox', { name: rejected.title });
  fireEvent.click(rejectedCheckbox);
  await flushUpdates();
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível atualizar a tarefa.');
  expect(screen.getByRole('checkbox', { name: rejected.title })).not.toBeChecked();
  expect(screen.getByText('Atrasada desde 04/03/2026')).toBeInTheDocument();
  expect(confirmed.plannedDate).toBe(origin);
  expect(rejected.plannedDate).toBe(origin);
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(2);
  expect(today).toBe('2026-03-05');
});

it('CA-4: aplica filtros, prioridade e ordenação à projeção de hoje sem duplicar tarefas', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 5, 12));
  const today = localDate();
  const late = todo(1, 'Atrasada alta', '2026-03-04', { priority: 'alta' });
  const current = todo(2, 'Atual média', today, { priority: 'media' });
  const completed = todo(3, 'Atual concluída alta', today, { priority: 'alta', done: true });
  const fetchMock = vi.fn((url: string, _init?: RequestInit) => Promise.resolve(Response.json(
    url.includes('?') ? [current, completed] : [late, current, completed],
  )));
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel includeOverdue />);

  await flushUpdates();
  screen.getByRole('checkbox', { name: late.title });
  const checkboxes = () => screen.getAllByRole('listitem').map((item) =>
    item.querySelector('input[type="checkbox"]')?.getAttribute('aria-label'),
  );
  expect(checkboxes()).toEqual([late.title, completed.title, current.title]);
  expect(screen.getAllByText('Atrasada desde 04/03/2026')).toHaveLength(1);
  expect(screen.getAllByRole('checkbox', { name: late.title })).toHaveLength(1);

  fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
  fireEvent.change(screen.getByLabelText('Filtrar importância'), { target: { value: 'alta' } });
  expect(checkboxes()).toEqual([late.title]);

  fireEvent.click(screen.getByRole('button', { name: 'Concluídas' }));
  expect(checkboxes()).toEqual([completed.title]);
  expect(fetchMock.mock.calls.filter(([url]) => url === '/api/todos')).toHaveLength(1);
});

it('CA-5: ao cruzar a meia-noite avança hoje, projeta a tarefa sem mutá-la e preserva outra data selecionada', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 5, 23, 59, 30));
  const previousToday = localDate();
  const nextToday = localDate(new Date(2026, 2, 6));
  const task = todo(4, 'Venceu à meia-noite', previousToday);
  const fetchMock = vi.fn((url: string, _init?: RequestInit) => Promise.resolve(Response.json(
    url.includes(`from=${previousToday}&to=${previousToday}`) ? [task] : url.includes('?') ? [] : [task],
  )));
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel includeOverdue />);
  await flushUpdates();
  expect(screen.getByRole('checkbox', { name: task.title })).toBeInTheDocument();
  expect(screen.queryByText('Atrasada desde 05/03/2026')).not.toBeInTheDocument();

  await act(async () => {
    await vi.advanceTimersByTimeAsync(30_000);
  });
  expect(screen.getByRole('navigation', { name: 'Navegação do dia' }).querySelector('time'))
    .toHaveAttribute('datetime', nextToday);
  expect(screen.getByRole('checkbox', { name: task.title })).toBeInTheDocument();
  expect(screen.getByText('Atrasada desde 05/03/2026')).toBeInTheDocument();
  expect(task.plannedDate).toBe(previousToday);
  expect(fetchMock.mock.calls.every(([, init]) => !init?.method)).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: 'Dia anterior' }));
  expect(screen.getByRole('navigation', { name: 'Navegação do dia' }).querySelector('time'))
    .toHaveAttribute('datetime', previousToday);
  expect(screen.queryByText('Atrasada desde 05/03/2026')).not.toBeInTheDocument();

  await act(async () => {
    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
  });
  expect(screen.getByRole('navigation', { name: 'Navegação do dia' }).querySelector('time'))
    .toHaveAttribute('datetime', previousToday);
  expect(screen.queryByText('Atrasada desde 05/03/2026')).not.toBeInTheDocument();
});

it('CA-6: bloqueia dados parciais enquanto a lista completa carrega e mostra erro se ela falha', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 5, 12));
  const current = todo(5, 'Parcial do dia', localDate());
  let resolveAll!: (response: Response) => void;
  const fullRequest = new Promise<Response>((resolve) => { resolveAll = resolve; });
  vi.stubGlobal('fetch', vi.fn((url: string) =>
    url.includes('?') ? Promise.resolve(Response.json([current])) : fullRequest,
  ));
  render(<TodosPanel includeOverdue />);
  await flushUpdates();
  expect(screen.getByRole('status', { name: 'Carregando tarefas' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: current.title })).not.toBeInTheDocument();

  await act(async () => resolveAll(new Response(null, { status: 400 })));
  await flushUpdates();
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as tarefas.');
  expect(screen.queryByRole('checkbox', { name: current.title })).not.toBeInTheDocument();
  expect(screen.queryByRole('list', { name: 'Tarefas' })).not.toBeInTheDocument();
});
