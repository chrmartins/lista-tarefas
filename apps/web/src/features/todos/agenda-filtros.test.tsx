import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '../../test-utils';
import { localDate } from './filter-store';
import { TodosPanel } from './todos-panel';

afterEach(() => vi.unstubAllGlobals());

it('CA-4: combina status e importância e diferencia filtro sem resultados de agenda vazia', async () => {
  const base = { createdAt: '2026-01-01T12:00:00Z', plannedDate: localDate() };
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json([
    { ...base, id: 1, title: 'Alta pendente', done: false, priority: 'alta' },
    { ...base, id: 2, title: 'Alta concluída', done: true, priority: 'alta' },
    { ...base, id: 3, title: 'Baixa pendente', done: false, priority: 'baixa' },
  ]))));
  render(<TodosPanel />);
  await screen.findByRole('checkbox', { name: 'Alta pendente' });
  fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
  fireEvent.change(screen.getByLabelText('Filtrar importância'), { target: { value: 'alta' } });
  expect(screen.getByRole('checkbox', { name: 'Alta pendente' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Alta concluída' })).not.toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Baixa pendente' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Concluídas' }));
  fireEvent.change(screen.getByLabelText('Filtrar importância'), { target: { value: 'baixa' } });
  expect(screen.getByText('Nenhuma tarefa corresponde ao filtro')).toBeInTheDocument();
  expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
});
