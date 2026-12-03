import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render } from '../../test-utils';
import { localDate } from './filter-store';
import { TodosPanel } from './todos-panel';

afterEach(() => vi.unstubAllGlobals());

it('CA-3: ordena importâncias e datas de criação e reordena após confirmação', async () => {
  const date = localDate();
  const items: Todo[] = [
    { id: 1, title: 'Baixa', priority: 'baixa', done: false, plannedDate: date, createdAt: '2026-01-01T10:00:00Z' },
    { id: 2, title: 'Média antiga', priority: 'media', done: false, plannedDate: date, createdAt: '2026-01-01T11:00:00Z' },
    { id: 3, title: 'Alta', priority: 'alta', done: false, plannedDate: date, createdAt: '2026-01-01T13:00:00Z' },
    { id: 4, title: 'Média nova', priority: 'media', done: false, plannedDate: date, createdAt: '2026-01-01T12:00:00Z' },
  ];
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    if (init?.method !== 'PATCH') return Promise.resolve(Response.json(items));
    const item = items.find((todo) => url.endsWith(`/${todo.id}`))!;
    return Promise.resolve(Response.json({ ...item, priority: 'alta' }));
  }));
  render(<TodosPanel />);
  await screen.findByRole('checkbox', { name: 'Alta' });
  const names = () => within(screen.getByRole('list', { name: 'Tarefas' }))
    .getAllByRole('checkbox').map((item) => item.getAttribute('aria-label'));
  expect(names()).toEqual(['Alta', 'Média antiga', 'Média nova', 'Baixa']);
  const priority = screen.getByRole('combobox', { name: 'Importância de Baixa' });
  expect(priority).toHaveDisplayValue('Baixa');
  fireEvent.change(priority, { target: { value: 'alta' } });
  await waitFor(() => expect(priority).toHaveDisplayValue('Alta'));
  expect(names()).toEqual(['Baixa', 'Alta', 'Média antiga', 'Média nova']);
});

it('CA-5: bloqueia alteração pendente e preserva importância confirmada quando PATCH falha', async () => {
  const item: Todo = { id: 1, title: 'Tarefa', priority: 'media', done: false, plannedDate: localDate(), createdAt: '2026-01-01T10:00:00Z' };
  let resolve!: (response: Response) => void;
  const pending = new Promise<Response>((done) => { resolve = done; });
  let patches = 0;
  vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method !== 'PATCH') return Promise.resolve(Response.json([item]));
    patches++;
    return pending;
  }));
  render(<TodosPanel />);
  const select = await screen.findByRole('combobox', { name: 'Importância de Tarefa' });
  fireEvent.change(select, { target: { value: 'alta' } });
  expect(select).toBeDisabled();
  expect(select).toHaveDisplayValue('Média');
  expect(screen.getByRole('checkbox', { name: 'Tarefa' })).toBeDisabled();
  expect(patches).toBe(1);
  await act(async () => resolve(new Response(null, { status: 400 })));
  expect(select).toBeEnabled();
  expect(select).toHaveDisplayValue('Média');
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível atualizar a tarefa');
});
