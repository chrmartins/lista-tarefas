import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '../../test-utils';
import { useTodos } from './use-todos';
import { localDate } from './filter-store';

function Observer({ name }: { name: string }) {
  const { todos, status, addTodo } = useTodos();
  return (
    <section aria-label={name}>
      <button onClick={() => void addTodo({ title: 'Compartilhada', plannedDate: localDate() })}>Criar</button>
      <span>{status}</span>
      {todos.map((todo) => <p key={todo.id}>{todo.title}</p>)}
    </section>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('CA-1: escrita confirmada atualiza os dois observadores do cache compartilhado', async () => {
  const created = { id: 1, title: 'Compartilhada', done: false, createdAt: '2026-01-01T00:00:00.000Z', plannedDate: '2026-01-01', priority: 'media' };
  const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
    Promise.resolve(init?.method === 'POST' ? Response.json(created, { status: 201 }) : Response.json([])),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(<><Observer name="Primeiro" /><Observer name="Segundo" /></>);
  const first = within(screen.getByRole('region', { name: 'Primeiro' }));
  const second = within(screen.getByRole('region', { name: 'Segundo' }));
  expect(await first.findByText('ready')).toBeInTheDocument();
  expect(await second.findByText('ready')).toBeInTheDocument();
  fireEvent.click(first.getByRole('button', { name: 'Criar' }));
  expect(await first.findByText('Compartilhada')).toBeInTheDocument();
  expect(await second.findByText('Compartilhada')).toBeInTheDocument();
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
  expect(fetchMock.mock.calls.filter(([, init]) => !init?.method)).toHaveLength(1);
});
