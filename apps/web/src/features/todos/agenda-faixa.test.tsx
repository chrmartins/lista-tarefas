import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render } from '../../test-utils';
import { TodosPanel } from './todos-panel';

// Quinta-feira, 01/01/2026: a semana vai de segunda 29/12/2025 a domingo 04/01/2026.

function todo(id: number, title: string, plannedDate: string, options: Partial<Todo> = {}): Todo {
  return { id, title, done: false, createdAt: `${plannedDate}T12:00:00.000Z`, plannedDate, priority: 'media', ...options };
}

type Options = { weekGet?: 'pendente' | 'erro'; includeOverdue?: boolean };

function api(records: Todo[], { weekGet }: Options = {}) {
  return vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (init?.method === 'POST') {
      const body = JSON.parse(init.body as string) as Pick<Todo, 'title' | 'plannedDate' | 'priority'>;
      const created = todo(records.length + 100, body.title, body.plannedDate, { priority: body.priority });
      records.push(created);
      return Promise.resolve(Response.json(created, { status: 201 }));
    }
    if (init?.method === 'PATCH') {
      const task = records.find((item) => item.id === Number(url.pathname.split('/').at(-1)))!;
      Object.assign(task, JSON.parse(init.body as string) as Partial<Todo>);
      return Promise.resolve(Response.json(task));
    }
    const from = url.searchParams.get('from')!;
    const to = url.searchParams.get('to')!;
    if (from !== to) {
      if (weekGet === 'pendente') return new Promise<Response>(() => undefined);
      if (weekGet === 'erro') return Promise.resolve(new Response(null, { status: 403 }));
    }
    return Promise.resolve(Response.json(records.filter((item) => item.plannedDate >= from && item.plannedDate <= to)));
  });
}

async function settle() {
  await act(async () => {
    for (let index = 0; index < 6; index++) await Promise.resolve();
  });
}

function strip() {
  return within(screen.getByRole('group', { name: 'Faixa de dias' }));
}

function dia(iso: string) {
  return strip().getByRole('button', { name: new RegExp(`${iso.split('-').reverse().join('/')}`) });
}

async function open(records: Todo[], options?: Options) {
  vi.stubGlobal('fetch', api(records, options));
  render(<TodosPanel includeOverdue={options?.includeOverdue} />);
  await settle();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 0, 1, 12));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('CA-2: mostra sete botões de segunda a domingo com dia, número e contagem, e vira o ano', async () => {
  await open([todo(1, 'A', '2026-01-01'), todo(2, 'B', '2026-01-01'), todo(3, 'C', '2025-12-30')]);

  const buttons = strip().getAllByRole('button');
  expect(buttons).toHaveLength(7);
  expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
    'segunda-feira, 29/12/2025: 0 tarefas',
    'terça-feira, 30/12/2025: 1 tarefa',
    'quarta-feira, 31/12/2025: 0 tarefas',
    'quinta-feira, 01/01/2026: 2 tarefas',
    'sexta-feira, 02/01/2026: 0 tarefas',
    'sábado, 03/01/2026: 0 tarefas',
    'domingo, 04/01/2026: 0 tarefas',
  ]);
  expect(buttons[3]).toHaveTextContent('qui');
  expect(buttons[3]).toHaveTextContent('1');
  expect(buttons[3]).toHaveTextContent('2');

  fireEvent.click(dia('2026-01-04'));
  await settle();
  expect(dia('2025-12-29')).toBeInTheDocument();
  expect(dia('2026-01-04')).toHaveAttribute('aria-pressed', 'true');
});

it('CA-3: marca alta pendente, ignora concluída e atrasadas, e a contagem não muda com filtros', async () => {
  await open([
    todo(1, 'Hoje', '2026-01-01'),
    todo(2, 'Alta pendente', '2026-01-02', { priority: 'alta' }),
    todo(3, 'Alta feita', '2026-01-03', { priority: 'alta', done: true }),
    todo(4, 'Atrasada', '2025-12-30'),
  ], { includeOverdue: true });

  expect(dia('2026-01-02')).toHaveAccessibleName('sexta-feira, 02/01/2026: 1 tarefa, com tarefa de alta importância pendente');
  expect(dia('2026-01-03')).toHaveAccessibleName('sábado, 03/01/2026: 1 tarefa');
  // atrasada conta só no próprio dia, e o dia aberto não ganha a atrasada projetada
  expect(dia('2025-12-30')).toHaveAccessibleName('terça-feira, 30/12/2025: 1 tarefa');
  expect(dia('2026-01-01')).toHaveAccessibleName('quinta-feira, 01/01/2026: 1 tarefa');

  fireEvent.click(screen.getByRole('button', { name: 'Concluídas' }));
  fireEvent.change(screen.getByLabelText('Filtrar importância'), { target: { value: 'alta' } });
  await settle();
  expect(dia('2026-01-01')).toHaveAccessibleName('quinta-feira, 01/01/2026: 1 tarefa');
  expect(dia('2026-01-02')).toHaveAccessibleName('sexta-feira, 02/01/2026: 1 tarefa, com tarefa de alta importância pendente');
});

it('CA-4: clicar num dia abre esse dia mantendo os filtros; destaca o aberto e identifica hoje', async () => {
  await open([todo(1, 'Hoje', '2026-01-01'), todo(2, 'Outra pendente', '2026-01-02'), todo(3, 'Outra feita', '2026-01-02', { done: true })]);

  fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
  expect(dia('2026-01-01')).toHaveAttribute('aria-pressed', 'true');
  expect(dia('2026-01-01')).toHaveAttribute('aria-current', 'date');
  expect(dia('2026-01-02')).toHaveAttribute('aria-pressed', 'false');
  expect(dia('2026-01-02')).not.toHaveAttribute('aria-current');

  fireEvent.click(dia('2026-01-02'));
  await settle();

  const nav = within(screen.getByRole('navigation', { name: 'Navegação do dia' }));
  expect(nav.getByText('02/01/2026')).toHaveAttribute('datetime', '2026-01-02');
  expect(dia('2026-01-02')).toHaveAttribute('aria-pressed', 'true');
  expect(dia('2026-01-01')).toHaveAttribute('aria-pressed', 'false');
  expect(dia('2026-01-01')).toHaveAttribute('aria-current', 'date');
  expect(screen.getByRole('button', { name: 'Pendentes' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('checkbox', { name: 'Outra pendente' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Outra feita' })).not.toBeInTheDocument();
});

it('CA-5: as setas de semana e Hoje movem 7 dias e voltam, mantendo o dia da semana', async () => {
  await open([todo(1, 'Hoje', '2026-01-01'), todo(2, 'Semana seguinte', '2026-01-08')]);
  const nav = within(screen.getByRole('navigation', { name: 'Navegação do dia' }));

  fireEvent.click(nav.getByRole('button', { name: 'Próxima semana' }));
  await settle();
  expect(nav.getByText('08/01/2026')).toHaveAttribute('datetime', '2026-01-08');
  expect(dia('2026-01-05')).toBeInTheDocument();
  expect(dia('2026-01-08')).toHaveAttribute('aria-pressed', 'true');
  expect(dia('2026-01-08')).toHaveAccessibleName('quinta-feira, 08/01/2026: 1 tarefa');

  fireEvent.click(nav.getByRole('button', { name: 'Semana anterior' }));
  fireEvent.click(nav.getByRole('button', { name: 'Semana anterior' }));
  await settle();
  expect(nav.getByText('25/12/2025')).toHaveAttribute('datetime', '2025-12-25');
  expect(dia('2025-12-22')).toBeInTheDocument();

  fireEvent.click(nav.getByRole('button', { name: 'Hoje' }));
  await settle();
  expect(nav.getByText('01/01/2026')).toHaveAttribute('datetime', '2026-01-01');
  expect(dia('2025-12-29')).toBeInTheDocument();
  expect(dia('2026-01-01')).toHaveAttribute('aria-pressed', 'true');
});

it('CA-6: sem faixa nas visões Semana e Mês', async () => {
  await open([todo(1, 'Hoje', '2026-01-01')]);
  expect(screen.getByRole('group', { name: 'Faixa de dias' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /^Semana$/ }));
  await settle();
  expect(screen.queryByRole('group', { name: 'Faixa de dias' })).not.toBeInTheDocument();
  expect(screen.getByLabelText('Dias da semana')).toBeInTheDocument();
  expect(screen.getAllByRole('region').filter((section) => section.className.includes('week-day'))).toHaveLength(7);

  fireEvent.click(screen.getByRole('button', { name: /^Mês$/ }));
  await settle();
  expect(screen.queryByRole('group', { name: 'Faixa de dias' })).not.toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Calendário de Janeiro de 2026' })).toBeInTheDocument();
});

it.each(['pendente', 'erro'] as const)('CA-7: com a consulta da semana %s, os dias aparecem sem contagem e a lista segue', async (weekGet) => {
  await open([todo(1, 'Da lista', '2026-01-01', { priority: 'alta' })], { weekGet });

  expect(await screen.findByRole('checkbox', { name: 'Da lista' })).toBeInTheDocument();
  expect(strip().getAllByRole('button')).toHaveLength(7);
  expect(dia('2026-01-01')).toHaveAccessibleName('quinta-feira, 01/01/2026');
  expect(dia('2026-01-01')).not.toHaveTextContent('▲');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.queryByRole('status', { name: 'Carregando tarefas' })).not.toBeInTheDocument();
});

it('CA-7: criar e concluir atualizam a contagem e a marca da faixa', async () => {
  await open([todo(1, 'Existente', '2026-01-01')]);
  expect(dia('2026-01-01')).toHaveAccessibleName('quinta-feira, 01/01/2026: 1 tarefa');

  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Urgente' } });
  fireEvent.change(screen.getByLabelText('Importância'), { target: { value: 'alta' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  await waitFor(() => expect(dia('2026-01-01')).toHaveAccessibleName(
    'quinta-feira, 01/01/2026: 2 tarefas, com tarefa de alta importância pendente'));

  fireEvent.click(screen.getByRole('checkbox', { name: 'Urgente' }));
  await waitFor(() => expect(dia('2026-01-01')).toHaveAccessibleName('quinta-feira, 01/01/2026: 2 tarefas'));
});

it('CA-8: o placeholder traz o dia da semana aberto e o nome acessível segue "Nova tarefa"', async () => {
  await open([]);
  const campo = screen.getByRole('textbox', { name: 'Nova tarefa' });
  expect(campo).toHaveAttribute('placeholder', 'O que você vai fazer na quinta?');

  fireEvent.click(dia('2026-01-03'));
  await settle();
  expect(screen.getByRole('textbox', { name: 'Nova tarefa' })).toHaveAttribute('placeholder', 'O que você vai fazer no sábado?');

  fireEvent.click(dia('2026-01-04'));
  await settle();
  expect(screen.getByRole('textbox', { name: 'Nova tarefa' })).toHaveAttribute('placeholder', 'O que você vai fazer no domingo?');
});

it('faixa rolável: leva o dia aberto ao centro ao carregar e ao mudar de dia, sem animação com movimento reduzido', async () => {
  const scroll = vi.fn();
  const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
  Element.prototype.scrollIntoView = function (this: Element, options?: ScrollIntoViewOptions) {
    scroll(this.getAttribute('aria-label'), options);
  };
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  try {
    await open([todo(1, 'A', '2026-01-01')]);
    expect(scroll).toHaveBeenLastCalledWith(expect.stringContaining('quinta-feira, 01/01/2026'), { inline: 'center', block: 'nearest', behavior: 'auto' });

    fireEvent.click(dia('2026-01-04'));
    await settle();
    expect(scroll).toHaveBeenLastCalledWith(expect.stringContaining('domingo, 04/01/2026'), { inline: 'center', block: 'nearest', behavior: 'auto' });

    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    fireEvent.click(dia('2026-01-02'));
    await settle();
    expect(scroll).toHaveBeenLastCalledWith(expect.stringContaining('sexta-feira, 02/01/2026'), { inline: 'center', block: 'nearest', behavior: 'smooth' });
  } finally {
    if (original) Object.defineProperty(Element.prototype, 'scrollIntoView', original);
    else Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  }
});
