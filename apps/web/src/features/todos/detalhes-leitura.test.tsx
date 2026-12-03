import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render } from '../../test-utils';
import { localDate } from './filter-store';
import { TodosPanel } from './todos-panel';

const today = () => localDate();

function todo(id: number, title: string, options: Partial<Todo> = {}): Todo {
  return { id, title, done: false, createdAt: '2026-01-02T12:00:00.000Z', plannedDate: today(), priority: 'media', ...options };
}

function api(records: Todo[]) {
  vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (init?.method === 'PATCH') {
      const task = records.find((item) => item.id === Number(url.pathname.split('/').at(-1)))!;
      Object.assign(task, JSON.parse(init.body as string) as Partial<Todo>);
      return Promise.resolve(Response.json(task));
    }
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    return Promise.resolve(Response.json(from && to ? records.filter((item) => item.plannedDate >= from && item.plannedDate <= to) : records));
  }));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const botao = (titulo: string, sufixo = '') => screen.findByRole('button', { name: `Detalhes de ${titulo}${sufixo}` });

it('CA-1: Detalhes vem antes do selo e o sufixo só aparece com descrição, no Dia e na Semana', async () => {
  api([todo(1, 'Com texto', { description: 'algo' }), todo(2, 'Sem texto')]);
  render(<TodosPanel />);
  const comTexto = await botao('Com texto', ' (com descrição)');
  await botao('Sem texto');
  expect(screen.queryByRole('button', { name: 'Detalhes de Sem texto (com descrição)' })).not.toBeInTheDocument();
  const selo = screen.getByRole('combobox', { name: 'Importância de Com texto' });
  expect(comTexto.compareDocumentPosition(selo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Semana', exact: true } as never));
  const semana = await screen.findByRole('list', { name: /^Tarefas de/ });
  const botaoSemana = within(semana).getByRole('button', { name: 'Detalhes de Com texto (com descrição)' });
  expect(botaoSemana.compareDocumentPosition(within(semana).getByRole('combobox', { name: 'Importância de Com texto' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(semana).getByRole('button', { name: 'Detalhes de Sem texto' })).toBeInTheDocument();
});

it('CA-3: botão e título abrem e fecham; checkbox, selo e botão de outro não contam como título', async () => {
  api([todo(1, 'Primeira'), todo(2, 'Segunda')]);
  render(<TodosPanel />);
  const detalhes = await botao('Primeira');
  expect(detalhes).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(detalhes);
  const painel = screen.getByRole('region', { name: 'Detalhes de Primeira' });
  expect(detalhes).toHaveAttribute('aria-expanded', 'true');
  expect(detalhes).toHaveAttribute('aria-controls', painel.id);
  expect(painel.closest('li')).toBe(detalhes.closest('li'));
  fireEvent.click(detalhes);
  expect(screen.queryByRole('region', { name: /^Detalhes de/ })).not.toBeInTheDocument();
  expect(detalhes).toHaveAttribute('aria-expanded', 'false');

  const item = detalhes.closest('li')!;
  fireEvent.click(item);
  expect(screen.getByRole('region', { name: 'Detalhes de Primeira' })).toBeInTheDocument();
  fireEvent.click(item);
  expect(screen.queryByRole('region', { name: /^Detalhes de/ })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('checkbox', { name: 'Primeira' }));
  fireEvent.click(screen.getByRole('combobox', { name: 'Importância de Primeira' }));
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Primeira' })).toBeEnabled());
  expect(screen.queryByRole('region', { name: /^Detalhes de/ })).not.toBeInTheDocument();
});

it('CA-4: abrir o painel de outra tarefa fecha o primeiro', async () => {
  api([todo(1, 'Primeira'), todo(2, 'Segunda')]);
  render(<TodosPanel />);
  fireEvent.click(await botao('Primeira'));
  fireEvent.click(await botao('Segunda'));
  expect(screen.getAllByRole('region', { name: /^Detalhes de/ })).toHaveLength(1);
  expect(screen.getByRole('region', { name: 'Detalhes de Segunda' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Detalhes de Primeira' })).toHaveAttribute('aria-expanded', 'false');
});

it('CA-5: foco no painel ao abrir e no botão ao fechar; o botão é nativo (Enter e Espaço o acionam)', async () => {
  api([todo(1, 'Primeira')]);
  render(<TodosPanel />);
  const detalhes = await botao('Primeira');
  // Enter e Espaço só valem num <button> nativo: o jsdom não os traduz em clique, o e2e prova pelo teclado.
  expect(detalhes.tagName).toBe('BUTTON');
  expect(detalhes).toHaveAttribute('type', 'button');
  expect(detalhes).not.toHaveAttribute('tabindex');
  fireEvent.click(detalhes);
  const painel = screen.getByRole('region', { name: 'Detalhes de Primeira' });
  expect(painel).toHaveAttribute('tabindex', '-1');
  expect(painel).toHaveFocus();
  fireEvent.click(detalhes);
  expect(detalhes).toHaveFocus();
});

it('CA-6: preserva quebras de linha, mostra "Sem descrição." e não interpreta HTML', async () => {
  const html = '<b>x</b> <script>alert(1)</script> <img src=x onerror=alert(1)>';
  api([todo(1, 'Com', { description: `linha 1\nlinha 2\n${html}` }), todo(2, 'Sem')]);
  render(<TodosPanel />);
  fireEvent.click(await botao('Com', ' (com descrição)'));
  const painel = screen.getByRole('region', { name: 'Detalhes de Com' });
  expect(painel.querySelector('.todo-description')!.textContent).toBe(`linha 1\nlinha 2\n${html}`);
  expect(painel.querySelector('b, script, img')).toBeNull();
  fireEvent.click(await botao('Sem'));
  expect(within(screen.getByRole('region', { name: 'Detalhes de Sem' })).getByText('Sem descrição.')).toBeInTheDocument();
});

it('CA-7: só http e https viram link seguro; o resto fica como texto', async () => {
  api([todo(1, 'Links', { description: 'ver https://a.com/x, e (http://b.org). javascript:alert(1) mailto:a@b.c ftp://c.d data:text/html,oi www.e.com' })]);
  render(<TodosPanel />);
  fireEvent.click(await botao('Links', ' (com descrição)'));
  const painel = screen.getByRole('region', { name: 'Detalhes de Links' });
  const links = within(painel).getAllByRole('link');
  expect(links.map((link) => link.getAttribute('href'))).toEqual(['https://a.com/x', 'http://b.org']);
  for (const link of links) {
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  expect(painel.textContent).toContain('x, e (http://b.org). javascript:alert(1) mailto:a@b.c ftp://c.d data:text/html,oi www.e.com');
});

it('CA-8: o rodapé mostra a data original e acompanha a importância e a conclusão com o painel aberto', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-01-07T12:00:00'));
  api([todo(1, 'Velha', { plannedDate: '2026-01-05', createdAt: '2026-01-03T12:00:00' })]);
  render(<TodosPanel includeOverdue />);
  expect(await screen.findByText('Atrasada desde 05/01/2026')).toBeInTheDocument();
  fireEvent.click(await botao('Velha'));
  const rodape = () => within(screen.getByRole('region', { name: 'Detalhes de Velha' }));
  expect(rodape().getByText('05/01/2026')).toBeInTheDocument();
  expect(rodape().getByText('03/01/2026')).toBeInTheDocument();
  expect(rodape().getByText('Criada em')).toBeInTheDocument();
  expect(rodape().getByText('Média')).toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox', { name: 'Importância de Velha' }), { target: { value: 'alta' } });
  await waitFor(() => expect(rodape().getByText('Alta')).toBeInTheDocument());
  expect(rodape().getByText('05/01/2026')).toBeInTheDocument();
});

it('CA-8: concluir a tarefa com o painel aberto não o fecha', async () => {
  api([todo(1, 'Feita')]);
  render(<TodosPanel />);
  fireEvent.click(await botao('Feita'));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Feita' }));
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Feita' })).toBeChecked());
  expect(screen.getByRole('region', { name: 'Detalhes de Feita' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Detalhes de Feita' })).toHaveAttribute('aria-expanded', 'true');
});

it('CA-9: na Semana, Detalhes abre o Dia da tarefa com o painel aberto e em foco', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-01-07T12:00:00'));
  api([todo(1, 'Sexta', { plannedDate: '2026-01-09', description: 'texto' })]);
  render(<TodosPanel />);
  fireEvent.click(screen.getByRole('button', { name: 'Semana', exact: true } as never));
  expect(screen.queryByRole('region', { name: /^Detalhes/ })).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: 'Detalhes de Sexta (com descrição)' }));
  const painel = await screen.findByRole('region', { name: 'Detalhes de Sexta' });
  expect(screen.getByRole('button', { name: 'Dia', exact: true } as never)).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Data planejada')).toHaveValue('2026-01-09');
  await waitFor(() => expect(painel).toHaveFocus());
  expect(screen.queryByRole('list', { name: /^Tarefas de/ })).not.toBeInTheDocument();
});
