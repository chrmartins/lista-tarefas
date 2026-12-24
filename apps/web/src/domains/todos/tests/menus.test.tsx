import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render, escolher } from '@/test-utils';
import { localDate } from '@/lib/dates';
import { TodosPanel } from '../todos-panel';

afterEach(() => vi.unstubAllGlobals());

function comTarefas() {
  const base = { createdAt: '2026-01-01T12:00:00Z', plannedDate: localDate(), done: false };
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json([
    { ...base, id: 1, title: 'Alta', priority: 'alta' },
    { ...base, id: 2, title: 'Baixa', priority: 'baixa' },
  ]))));
}

it('Filtros e mês/ano ficam fechados em menus e abrem logo abaixo do botão', async () => {
  comTarefas();
  render(<TodosPanel />);
  await screen.findByRole('checkbox', { name: 'Alta' });
  const filtros = screen.getByRole('button', { name: 'Filtros' });
  expect(filtros).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('group', { name: 'Filtrar tarefas' })).not.toBeInTheDocument();
  fireEvent.click(filtros);
  expect(filtros).toHaveAttribute('aria-expanded', 'true');
  const grupo = screen.getByRole('group', { name: 'Filtrar tarefas' });
  expect(filtros).toHaveAttribute('aria-controls', grupo.parentElement!.id);

  const mesAno = screen.getByRole('button', { name: /^Mês e ano: / });
  expect(mesAno).toHaveTextContent(/^[A-ZÇ][a-zç]+ \d{4}$/);
  expect(screen.queryByLabelText('Ano')).not.toBeInTheDocument();
  fireEvent.click(mesAno);
  expect(screen.getByRole('group', { name: 'Mês e ano' })).toBeInTheDocument();
});

it('Esc fecha o menu e devolve o foco ao botão; clicar fora também fecha', async () => {
  comTarefas();
  render(<TodosPanel />);
  await screen.findByRole('checkbox', { name: 'Alta' });
  const filtros = screen.getByRole('button', { name: 'Filtros' });
  fireEvent.click(filtros);
  const pendentes = screen.getByRole('button', { name: 'Pendentes' });
  pendentes.focus();
  fireEvent.keyDown(pendentes, { key: 'Escape' });
  expect(filtros).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(filtros).toHaveFocus());

  fireEvent.click(filtros);
  const fora = document.body;
  fireEvent.pointerDown(fora, { pointerType: 'mouse' });
  fireEvent.mouseDown(fora);
  fireEvent.pointerUp(fora, { pointerType: 'mouse' });
  fireEvent.mouseUp(fora);
  fireEvent.click(fora);
  await waitFor(() => expect(filtros).toHaveAttribute('aria-expanded', 'false'));
});

it('com o menu fechado, o botão Filtros diz quantos filtros estão ativos', async () => {
  comTarefas();
  render(<TodosPanel />);
  await screen.findByRole('checkbox', { name: 'Alta' });
  fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
  fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
  expect(screen.getByRole('button', { name: 'Filtros (1 ativo)' })).toBeInTheDocument();
  await escolher(screen.getByLabelText('Filtrar importância'), 'Alta');
  const filtros = screen.getByRole('button', { name: 'Filtros (2 ativos)' });
  fireEvent.keyDown(filtros, { key: 'Escape' });
  expect(filtros).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('checkbox', { name: 'Baixa' })).not.toBeInTheDocument();
  expect(filtros).toHaveTextContent('2');
});
