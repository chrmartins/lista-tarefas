import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render } from '../../test-utils';
import { TodosPanel } from './todos-panel';

function todo(id: number, title: string, plannedDate: string, options: Partial<Todo> = {}): Todo {
  return { id, title, done: false, createdAt: `${plannedDate}T12:00:00.000Z`, plannedDate, priority: 'media', ...options };
}

function api(records: Todo[]) {
  return vi.fn((input: string) => {
    const url = new URL(input, 'http://localhost');
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    if (!from || !to) return Promise.resolve(Response.json(records));
    return Promise.resolve(Response.json(records.filter((item) => item.plannedDate >= from && item.plannedDate <= to)));
  });
}

async function settle() {
  await act(async () => {
    for (let index = 0; index < 6; index++) await Promise.resolve();
  });
}

async function openMonth() {
  fireEvent.click(screen.getByRole('button', { name: /^Mês$/ }));
  await settle();
}

function monthYear() {
  return `${(screen.getByLabelText('Ano') as HTMLInputElement).value}-${(screen.getByLabelText('Mês') as HTMLSelectElement).value}`;
}

/** Escolhe o mês no select e digita o ano de quatro dígitos, como a pessoa faria. */
async function pickMonth(value: string) {
  const [year, month] = value.split('-');
  fireEvent.change(screen.getByLabelText('Mês'), { target: { value: month } });
  await settle();
  fireEvent.change(screen.getByLabelText('Ano'), { target: { value: year } });
  await settle();
}

function cell(day: string) {
  return screen.getByRole('button', { name: new RegExp(`^${day}:`) });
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

it('CA-1: o seletor abre Mês em 1999 e 2101 sem ajustar o ano, a partir de Dia, Semana e Mês', async () => {
  setClock('2026-03-10T12:00:00');
  const fetchMock = api([]);
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel includeOverdue />);
  await settle();

  expect(monthYear()).toBe('2026-03');
  expect(within(screen.getByLabelText('Mês')).getAllByRole('option').map((option) => option.textContent)).toEqual(['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']);
  await pickMonth('1999-02');
  expect(screen.getByRole('navigation', { name: 'Navegação do mês' })).toHaveTextContent('Fevereiro de 1999');
  expect(fetchMock).toHaveBeenCalledWith('/api/todos?from=1999-02-01&to=1999-02-28', expect.anything());
  expect(screen.getByRole('button', { name: /^Mês$/ })).toHaveAttribute('aria-pressed', 'true');

  fireEvent.click(screen.getByRole('button', { name: /^Semana$/ }));
  await settle();
  expect(screen.getByRole('navigation', { name: 'Navegação da semana' })).toBeVisible();
  await pickMonth('2101-12');
  expect(screen.getByRole('navigation', { name: 'Navegação do mês' })).toHaveTextContent('Dezembro de 2101');
  expect(fetchMock).toHaveBeenCalledWith('/api/todos?from=2101-12-01&to=2101-12-31', expect.anything());

  fireEvent.click(screen.getByRole('button', { name: /^Dia$/ }));
  await settle();
  expect(screen.getByRole('navigation', { name: 'Navegação do dia' })).toBeVisible();
  await pickMonth('1999-07');
  expect(screen.getByRole('navigation', { name: 'Navegação do mês' })).toHaveTextContent('Julho de 1999');
  expect(monthYear()).toBe('1999-07');
  expect(screen.getAllByRole('button', { name: /^\d\d\/07\/1999:/ })).toHaveLength(31);
  await pickMonth('2101-02');
  expect(screen.getAllByRole('button', { name: /^\d\d\/02\/2101:/ })).toHaveLength(28);
});

it('CA-1: navega entre meses anterior e próximo na virada de ano', async () => {
  setClock('2026-01-15T12:00:00');
  vi.stubGlobal('fetch', api([]));
  render(<TodosPanel includeOverdue />);
  await settle();
  await openMonth();
  const nav = screen.getByRole('navigation', { name: 'Navegação do mês' });
  fireEvent.click(within(nav).getByRole('button', { name: 'Mês anterior' }));
  await settle();
  expect(nav).toHaveTextContent('Dezembro de 2025');
  fireEvent.click(within(nav).getByRole('button', { name: 'Próximo mês' }));
  fireEvent.click(within(nav).getByRole('button', { name: 'Próximo mês' }));
  await settle();
  expect(nav).toHaveTextContent('Fevereiro de 2026');
  fireEvent.click(within(nav).getByRole('button', { name: 'Este mês' }));
  await settle();
  expect(nav).toHaveTextContent('Janeiro de 2026');
});

const records = [
  todo(1, 'Alta pendente', '2026-03-05', { priority: 'alta' }),
  todo(2, 'Alta concluída', '2026-03-05', { priority: 'alta', done: true }),
  todo(3, 'Baixa', '2026-03-05', { priority: 'baixa' }),
  todo(4, 'Só alta concluída', '2026-03-06', { priority: 'alta', done: true }),
  todo(5, 'Atrasada', '2026-03-02'),
];

it('CA-2: totais e concluídas ignoram filtros e não projetam atrasadas em hoje', async () => {
  setClock('2026-03-10T12:00:00');
  vi.stubGlobal('fetch', api(records));
  render(<TodosPanel includeOverdue />);
  await settle();
  fireEvent.click(screen.getByRole('button', { name: 'Concluídas' }));
  fireEvent.change(screen.getByLabelText('Filtrar importância'), { target: { value: 'baixa' } });
  await openMonth();

  const antes = [cell('05/03/2026'), cell('06/03/2026'), cell('02/03/2026'), cell('10/03/2026')].map((item) => item.getAttribute('aria-label'));
  expect(antes[0]).toContain('3 tarefas, 1 concluída');
  expect(antes[1]).toContain('1 tarefa, 1 concluída');
  expect(antes[2]).toContain('1 tarefa, 0 concluídas');
  expect(antes[3]).toContain('0 tarefas, 0 concluídas');
  expect(cell('05/03/2026')).toHaveTextContent('1/3');

  // os filtros voltam ao padrão na visão Dia e o calendário não muda
  fireEvent.click(screen.getByRole('button', { name: /^Dia$/ }));
  await settle();
  fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
  await openMonth();
  expect([cell('05/03/2026'), cell('06/03/2026'), cell('02/03/2026'), cell('10/03/2026')].map((item) => item.getAttribute('aria-label'))).toEqual(antes);
});

it('CA-3: o indicador de alta pendente deriva de todas as tarefas do dia, com qualquer filtro', async () => {
  setClock('2026-03-10T12:00:00');
  vi.stubGlobal('fetch', api(records));
  render(<TodosPanel includeOverdue />);
  await settle();
  fireEvent.click(screen.getByRole('button', { name: 'Concluídas' }));
  fireEvent.change(screen.getByLabelText('Filtrar importância'), { target: { value: 'baixa' } });
  await openMonth();

  expect(cell('05/03/2026')).toHaveAccessibleName(/com tarefa de alta importância pendente/);
  expect(cell('05/03/2026')).toHaveTextContent('▲ alta');
  expect(cell('06/03/2026')).not.toHaveAccessibleName(/alta importância/);
  expect(cell('06/03/2026')).not.toHaveTextContent('alta');
  expect(cell('02/03/2026')).not.toHaveAccessibleName(/alta importância/);
});

it('CA-4: selecionar um dia abre Dia nessa data e preserva os filtros', async () => {
  setClock('2026-03-10T12:00:00');
  vi.stubGlobal('fetch', api(records));
  render(<TodosPanel includeOverdue />);
  await settle();
  fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
  fireEvent.change(screen.getByLabelText('Filtrar importância'), { target: { value: 'alta' } });
  await openMonth();

  fireEvent.click(cell('05/03/2026'));
  await settle();
  expect(screen.getByRole('navigation', { name: 'Navegação do dia' }).querySelector('time')).toHaveAttribute('datetime', '2026-03-05');
  expect(screen.getByRole('button', { name: /^Dia$/ })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: /Pendentes/ })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Filtrar importância')).toHaveValue('alta');
  const lista = screen.getByRole('list', { name: 'Tarefas' });
  expect(within(lista).getAllByRole('checkbox').map((item) => item.getAttribute('aria-label'))).toEqual(['Alta pendente']);
});

it('CA-5: mês vazio mostra aviso sem erro e carregando mostra estado próprio', async () => {
  setClock('2026-03-10T12:00:00');
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  vi.stubGlobal('fetch', vi.fn((input: string) => (input.includes('from=2026-03-01&to=2026-03-31')
    ? gate.then(() => Response.json([]))
    : Promise.resolve(Response.json([])))));
  render(<TodosPanel includeOverdue />);
  await settle();
  fireEvent.click(screen.getByRole('button', { name: /^Mês$/ }));
  await settle();
  expect(screen.getByRole('status', { name: 'Carregando tarefas' })).toBeVisible();
  expect(screen.queryByRole('group', { name: /Calendário/ })).not.toBeInTheDocument();
  await act(async () => { release(); await gate; });
  await settle();
  expect(screen.getByText('Nenhuma tarefa neste mês.')).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Calendário de Março de 2026' })).toBeVisible();
});

it('CA-5: falha na consulta mensal mostra erro e não o aviso de mês vazio', async () => {
  setClock('2026-03-10T12:00:00');
  vi.stubGlobal('fetch', vi.fn((input: string) => Promise.resolve(
    input.includes('from=2026-03') ? new Response(null, { status: 400 }) : Response.json([]),
  )));
  render(<TodosPanel includeOverdue />);
  await settle();
  await openMonth();
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as tarefas.');
  expect(screen.queryByText('Nenhuma tarefa neste mês.')).not.toBeInTheDocument();
  expect(screen.queryByRole('group', { name: /Calendário/ })).not.toBeInTheDocument();
});

it('CA-5: resposta antiga de um mês não substitui o mês atual', async () => {
  setClock('2026-03-10T12:00:00');
  let releaseMarch: (response: Response) => void = () => undefined;
  const march = new Promise<Response>((resolve) => { releaseMarch = resolve; });
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    if (input.includes('from=2026-03')) return march;
    if (input.includes('from=2026-04')) return Promise.resolve(Response.json([todo(9, 'De abril', '2026-04-03')]));
    return Promise.resolve(Response.json([]));
  }));
  render(<TodosPanel includeOverdue />);
  await settle();
  fireEvent.click(screen.getByRole('button', { name: /^Mês$/ }));
  await settle();
  fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }));
  await settle();
  expect(cell('03/04/2026')).toHaveAccessibleName(/1 tarefa, 0 concluídas/);

  await act(async () => { releaseMarch(Response.json([todo(8, 'De março', '2026-03-05')])); await march; });
  await settle();
  expect(screen.getByRole('navigation', { name: 'Navegação do mês' })).toHaveTextContent('Abril de 2026');
  expect(cell('03/04/2026')).toHaveAccessibleName(/1 tarefa, 0 concluídas/);
  expect(screen.queryByRole('button', { name: /^05\/03\/2026/ })).not.toBeInTheDocument();
});

it('CA-1: ano incompleto não troca o período e o campo volta ao ano aberto ao sair', async () => {
  setClock('2026-03-10T12:00:00');
  const fetchMock = api([]);
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel includeOverdue />);
  await settle();
  const calls = fetchMock.mock.calls.length;

  const ano = screen.getByLabelText('Ano') as HTMLInputElement;
  fireEvent.change(ano, { target: { value: '199' } });
  await settle();
  expect(ano.value).toBe('199');
  expect(fetchMock.mock.calls.length).toBe(calls);
  expect(screen.getByRole('button', { name: /^Dia$/ })).toHaveAttribute('aria-pressed', 'true');

  fireEvent.blur(ano);
  expect(ano.value).toBe('2026');
});
