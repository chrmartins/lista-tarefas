import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { useTodoFilter } from './filter-store';
import { localDate } from '@/lib/dates';

function Observer() {
  const { view, date, filter, priorityFilter, setDate, setFilter, setPriorityFilter } = useTodoFilter();
  return (
    <>
      <output>{[view, date, filter, priorityFilter].join(' / ')}</output>
      <button onClick={() => {
        setDate('2026-03-05');
        setFilter('Pendentes');
        setPriorityFilter('alta');
      }}>Alterar</button>
    </>
  );
}

afterEach(() => vi.useRealTimers());

it('CA-1: inicia no dia local e mantém o estado da visão e dos filtros', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 4, 23, 30));
  render(<Observer />);
  expect(screen.getByText('Dia / 2026-03-04 / Todas / Todas')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Alterar' }));
  expect(screen.getByText('Dia / 2026-03-05 / Pendentes / alta')).toBeInTheDocument();
  expect(localDate()).toBe('2026-03-04');
});
