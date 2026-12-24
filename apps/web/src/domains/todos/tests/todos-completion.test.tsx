import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { botaoFiltro, grupoFiltros, render } from '@/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { TodosPanel } from '../todos-panel';

const todo = (id: number, title: string, done = false): Todo => ({
  id, title, done, createdAt: '2026-01-01T00:00:00.000Z', plannedDate: '2026-01-01', priority: 'media',
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function mockApi(initial: Todo[], patch?: (id: number, done: boolean) => Promise<Response>) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method !== 'PATCH') return Promise.resolve(Response.json(initial));
    const id = Number(url.split('/').pop());
    const { done } = JSON.parse(init.body as string) as { done: boolean };
    const current = initial.find((item) => item.id === id)!;
    return patch ? patch(id, done) : Promise.resolve(Response.json({ ...current, done }));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const titles = () => screen.queryAllByRole('listitem').map((item) => item.querySelector('[role="checkbox"]')?.getAttribute('aria-label'));
const filter = (name: 'Todas' | 'Pendentes' | 'Concluídas') => fireEvent.click(botaoFiltro(name));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('conclusão e filtros de tarefas', () => {
  it('CA-6: marca e desmarca a caixa após cada confirmação da API', async () => {
    const fetchMock = mockApi([todo(1, 'Estudar')]);
    render(<TodosPanel />);
    const checkbox = await screen.findByRole('checkbox', { name: 'Estudar' });
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    await waitFor(() => expect(checkbox).toBeChecked());
    expect(fetchMock).toHaveBeenCalledWith('/api/todos/1', expect.objectContaining({
      method: 'PATCH', body: JSON.stringify({ done: true }),
    }));
    fireEvent.click(checkbox);
    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(fetchMock).toHaveBeenCalledWith('/api/todos/1', expect.objectContaining({
      method: 'PATCH', body: JSON.stringify({ done: false }),
    }));
  });

  it('CA-7: filtra tarefas na ordem de criação e indica o filtro selecionado de forma acessível', async () => {
    mockApi([todo(1, 'A'), todo(2, 'B', true), todo(3, 'C'), todo(4, 'D', true)]);
    render(<TodosPanel />);
    await screen.findByRole('checkbox', { name: 'A' });
    const group = grupoFiltros();
    const selected = (name: string) => within(group).getByRole('button', { name, pressed: true });
    expect(selected('Todas')).toBeInTheDocument();
    expect(titles()).toEqual(['A', 'B', 'C', 'D']);
    filter('Pendentes');
    expect(selected('Pendentes')).toBeInTheDocument();
    expect(titles()).toEqual(['A', 'C']);
    filter('Concluídas');
    expect(selected('Concluídas')).toBeInTheDocument();
    expect(titles()).toEqual(['B', 'D']);
    filter('Todas');
    expect(selected('Todas')).toBeInTheDocument();
    expect(titles()).toEqual(['A', 'B', 'C', 'D']);
  });

  it('CA-8: confirmação move tarefas entre filtros sem mudar as demais', async () => {
    mockApi([todo(1, 'A'), todo(2, 'B', true), todo(3, 'C')]);
    render(<TodosPanel />);
    await screen.findByRole('checkbox', { name: 'A' });
    filter('Pendentes');
    fireEvent.click(screen.getByRole('checkbox', { name: 'A' }));
    await waitFor(() => expect(titles()).toEqual(['C']));
    filter('Concluídas');
    expect(titles()).toEqual(['A', 'B']);
    expect(screen.getByRole('checkbox', { name: 'B' })).toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'B' }));
    await waitFor(() => expect(titles()).toEqual(['A']));
    filter('Pendentes');
    expect(titles()).toEqual(['B', 'C']);
    expect(screen.getByRole('checkbox', { name: 'C' })).not.toBeChecked();
  });

  it('CA-9: recusa HTTP e falha de rede preservam estado, mostram erro e desabilitam durante cada atualização', async () => {
    const http = deferred<Response>();
    const network = deferred<Response>();
    mockApi([todo(1, 'Pendente'), todo(2, 'Concluída', true)], (id) => id === 1 ? http.promise : network.promise);
    render(<TodosPanel />);
    const pending = await screen.findByRole('checkbox', { name: 'Pendente' });
    const completed = screen.getByRole('checkbox', { name: 'Concluída' });
    fireEvent.click(pending);
    expect(pending).toBeDisabled();
    expect(pending).not.toBeChecked();
    expect(completed).toBeEnabled();
    await act(async () => http.resolve(new Response(null, { status: 400 })));
    expect(pending).toBeEnabled();
    expect(pending).not.toBeChecked();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível atualizar a tarefa');
    fireEvent.click(completed);
    expect(completed).toBeDisabled();
    expect(completed).toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await act(async () => network.reject(new TypeError('falha de rede')));
    expect(completed).toBeEnabled();
    expect(completed).toBeChecked();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível atualizar a tarefa');
  });

  it('mostra mensagem de filtro sem resultados sem confundi-la com lista vazia', async () => {
    mockApi([todo(1, 'A')]);
    render(<TodosPanel />);
    await screen.findByRole('checkbox', { name: 'A' });
    filter('Concluídas');
    expect(screen.getByText('Nenhuma tarefa corresponde ao filtro')).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('preserva PATCH confirmado quando o GET inicial retorna uma versão antiga', async () => {
    const get = deferred<Response>();
    const item = todo(1, 'Nova');
    vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') return Promise.resolve(Response.json(item, { status: 201 }));
      if (init?.method === 'PATCH') return Promise.resolve(Response.json({ ...item, done: true }));
      return get.promise;
    }));
    render(<TodosPanel />);
    fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Nova' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    const checkbox = await screen.findByRole('checkbox', { name: 'Nova' });
    fireEvent.click(checkbox);
    await waitFor(() => expect(checkbox).toBeChecked());
    await act(async () => get.resolve(Response.json([item])));
    expect(screen.getByRole('checkbox', { name: 'Nova' })).toBeChecked();
    expect(titles()).toEqual(['Nova']);
  });
});
