import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render } from '@/test-utils';
import { TodosPanel } from '../todos-panel';

// Quinta-feira, 01/01/2026. A agenda não arrasta no toque: só o Kanban (segurar ~300 ms) arrasta.

const tarefa: Todo = { id: 1, title: 'Só no mouse', done: false, createdAt: '2026-01-01T12:00:00.000Z', plannedDate: '2026-01-01', priority: 'media' };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date(2026, 0, 1, 12));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('CA-13: na agenda o toque segurado por 300 ms e movido não inicia arrasto (sem ficha, sem PATCH)', async () => {
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (init?.method) return Promise.resolve(Response.json({ ...tarefa }));
    const from = url.searchParams.get('from');
    return Promise.resolve(Response.json(from && from !== '2026-01-01' ? [] : [{ ...tarefa }]));
  });
  vi.stubGlobal('fetch', fetchMock);
  const { container } = render(<TodosPanel includeOverdue />);
  await act(async () => {
    for (let i = 0; i < 8; i++) await Promise.resolve();
  });
  const item = screen.getByText('Só no mouse', { selector: 'li' });
  fireEvent.pointerDown(item, { pointerId: 1, button: 0, clientX: 20, clientY: 20, pointerType: 'touch' });
  await act(async () => { vi.advanceTimersByTime(400); });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 200, clientY: 80, pointerType: 'touch' });
  expect(container.querySelector('.todo-drag-chip')).toBeNull();
  expect(item).not.toHaveAttribute('data-dragging');
  fireEvent.pointerUp(window, { pointerId: 1, clientX: 200, clientY: 80, pointerType: 'touch' });
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toEqual([]);
});
