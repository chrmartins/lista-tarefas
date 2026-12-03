import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render, withoutWeekStrip } from '../../test-utils';
import { localDate } from './filter-store';
import { TodosPanel } from './todos-panel';

afterEach(() => vi.unstubAllGlobals());

it('CA-1: navega entre dias e volta ao dia local atual', async () => {
  const fetchMock = vi.fn(() => Promise.resolve(Response.json([])));
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel />);
  const nav = within(screen.getByRole('navigation', { name: 'Navegação do dia' }));
  const today = localDate();
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = localDate(tomorrowDate);
  expect(nav.getByText(today.split('-').reverse().join('/'))).toHaveAttribute('datetime', today);
  fireEvent.click(nav.getByRole('button', { name: 'Próximo dia' }));
  expect(nav.getByText(tomorrow.split('-').reverse().join('/'))).toHaveAttribute('datetime', tomorrow);
  expect(fetchMock).toHaveBeenCalledWith(`/api/todos?from=${tomorrow}&to=${tomorrow}`, expect.anything());
  fireEvent.click(nav.getByRole('button', { name: 'Dia anterior' }));
  expect(nav.getByText(today.split('-').reverse().join('/'))).toBeInTheDocument();
  fireEvent.click(nav.getByRole('button', { name: 'Dia anterior' }));
  fireEvent.click(nav.getByRole('button', { name: 'Hoje' }));
  expect(nav.getByText(today.split('-').reverse().join('/'))).toBeInTheDocument();
});

it('CA-1: apresenta dados e data corretos ao retroceder e voltar a Hoje usando o cache', async () => {
  const today = localDate();
  const previousDate = new Date();
  previousDate.setDate(previousDate.getDate() - 1);
  const previous = localDate(previousDate);
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + 1);
  const next = localDate(nextDate);
  const titles: Record<string, string> = { [today]: 'Tarefa de hoje', [previous]: 'Tarefa anterior', [next]: 'Tarefa seguinte' };
  const fetchMock = vi.fn((url: string) => {
    const params = new URL(url, 'http://localhost').searchParams;
    const date = params.get('from')!;
    expect(params.get('to')).toBe(date);
    return Promise.resolve(Response.json([{ id: date === today ? 1 : date === previous ? 2 : 3, title: titles[date], done: false, createdAt: `${date}T12:00:00Z`, plannedDate: date, priority: 'media' }]));
  });
  vi.stubGlobal('fetch', withoutWeekStrip(fetchMock));
  render(<TodosPanel />);
  const nav = within(screen.getByRole('navigation', { name: 'Navegação do dia' }));
  const assertDate = (date: string) => expect(nav.getByText(date.split('-').reverse().join('/'))).toHaveAttribute('datetime', date);
  assertDate(today);
  expect(await screen.findByRole('checkbox', { name: 'Tarefa de hoje' })).toBeInTheDocument();

  fireEvent.click(nav.getByRole('button', { name: 'Próximo dia' }));
  assertDate(next);
  expect(await screen.findByRole('checkbox', { name: 'Tarefa seguinte' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Tarefa de hoje' })).not.toBeInTheDocument();

  fireEvent.click(nav.getByRole('button', { name: 'Dia anterior' }));
  assertDate(today);
  expect(await screen.findByRole('checkbox', { name: 'Tarefa de hoje' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Tarefa seguinte' })).not.toBeInTheDocument();

  fireEvent.click(nav.getByRole('button', { name: 'Dia anterior' }));
  assertDate(previous);
  expect(await screen.findByRole('checkbox', { name: 'Tarefa anterior' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Tarefa de hoje' })).not.toBeInTheDocument();

  fireEvent.click(nav.getByRole('button', { name: 'Hoje' }));
  assertDate(today);
  expect(await screen.findByRole('checkbox', { name: 'Tarefa de hoje' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Tarefa anterior' })).not.toBeInTheDocument();
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    `/api/todos?from=${today}&to=${today}`,
    `/api/todos?from=${next}&to=${next}`,
    `/api/todos?from=${previous}&to=${previous}`,
  ]);
});
