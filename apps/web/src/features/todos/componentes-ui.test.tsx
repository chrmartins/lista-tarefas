import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render } from '../../test-utils';
import { localDate } from './filter-store';
import { Button } from '../../components/ui/button';
import { TodosPanel } from './todos-panel';

function todo(id: number, title: string, options: Partial<Todo> = {}): Todo {
  return { id, title, done: false, createdAt: '2026-01-02T12:00:00.000Z', plannedDate: localDate(), priority: 'media', ...options };
}

/** API em memória: DELETE esconde a tarefa; o restore pode falhar com 500. */
function api(records: Todo[], options: { restoreFails?: boolean } = {}) {
  const hidden = new Map<number, Todo>();
  vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    const id = Number(url.pathname.split('/').filter(Boolean).find((part) => /^\d+$/.test(part)));
    if (init?.method === 'DELETE') {
      hidden.set(id, records.splice(records.findIndex((item) => item.id === id), 1)[0]);
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    if (init?.method === 'POST' && url.pathname.endsWith('/restore')) {
      if (options.restoreFails) return Promise.resolve(new Response('{}', { status: 500 }));
      records.push(hidden.get(id)!);
      return Promise.resolve(Response.json(hidden.get(id)));
    }
    if (init?.method === 'PATCH') {
      const task = records.find((item) => item.id === id)!;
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
  vi.unstubAllGlobals();
});

const slot = (element: HTMLElement) => element.getAttribute('data-slot');

it('CA-3: os botões de ação vêm do Button e mantêm nome acessível e aria-*', async () => {
  api([todo(1, 'Tarefa A')]);
  render(<TodosPanel />);
  const detalhes = await screen.findByRole('button', { name: 'Detalhes de Tarefa A' });
  const lixeira = screen.getByRole('button', { name: 'Excluir Tarefa A' });
  expect(detalhes).toHaveAttribute('aria-expanded', 'false');
  for (const nome of ['Semana anterior', 'Próxima semana', 'Hoje', /^Mês e ano/, 'Filtros']) {
    expect(slot(screen.getByRole('button', { name: nome }))).toBe('button');
  }
  expect(slot(detalhes)).toBe('button');
  expect(slot(lixeira)).toBe('button');
  expect(screen.getByRole('button', { name: /^Mês e ano/, expanded: false })).toBeInTheDocument();

  fireEvent.click(detalhes);
  expect(detalhes).toHaveAttribute('aria-expanded', 'true');
  const editar = screen.getByRole('button', { name: 'Editar' });
  expect(slot(editar)).toBe('button');
  fireEvent.click(editar);
  expect(slot(screen.getByRole('button', { name: 'Salvar' }))).toBe('button');
  expect(slot(screen.getByRole('button', { name: 'Cancelar' }))).toBe('button');

});

it('CA-3: Limpar busca e Desfazer também vêm do Button', async () => {
  api([todo(1, 'Tarefa A')]);
  render(<TodosPanel />);
  await screen.findByRole('button', { name: 'Detalhes de Tarefa A' });
  fireEvent.change(screen.getByLabelText('Buscar tarefas'), { target: { value: 'abc' } });
  expect(slot(screen.getByRole('button', { name: 'Limpar busca' }))).toBe('button');
  fireEvent.click(screen.getByRole('button', { name: 'Limpar busca' }));

  fireEvent.click(screen.getByRole('button', { name: 'Excluir Tarefa A' }));
  fireEvent.click(within(screen.getByRole('alertdialog', { name: 'Excluir esta tarefa?' })).getByRole('button', { name: 'Excluir' }));
  expect(slot(await screen.findByRole('button', { name: 'Desfazer' }))).toBe('button');
});

it('CA-4: os campos vêm de Input, Select e Textarea nativos e mantêm rótulo, aria-invalid e aria-describedby', async () => {
  api([todo(1, 'Tarefa A')]);
  render(<TodosPanel />);
  await screen.findByRole('button', { name: 'Detalhes de Tarefa A' });

  const busca = screen.getByLabelText('Buscar tarefas');
  expect(busca.tagName).toBe('INPUT');
  expect(slot(busca)).toBe('input');
  const data = screen.getByLabelText('Data planejada');
  expect(data).toHaveAttribute('type', 'date');
  expect(slot(data)).toBe('input');
  const importancia = screen.getByLabelText('Importância');
  expect(importancia.tagName).toBe('SELECT');
  expect(slot(importancia)).toBe('select');
  const linha = screen.getByRole('combobox', { name: 'Importância de Tarefa A' });
  expect(linha.tagName).toBe('SELECT');
  expect(slot(linha)).toBe('select');

  fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
  const filtro = screen.getByLabelText('Filtrar importância');
  expect(filtro.tagName).toBe('SELECT');
  expect(slot(filtro)).toBe('select');

  // título vazio: aria-invalid e aria-describedby apontam para o alerta
  const titulo = screen.getByLabelText('Nova tarefa');
  expect(slot(titulo)).toBe('input');
  fireEvent.submit(titulo.closest('form')!);
  await waitFor(() => expect(titulo).toHaveAttribute('aria-invalid', 'true'));
  const erro = document.getElementById(titulo.getAttribute('aria-describedby')!)!;
  expect(erro).toHaveAttribute('role', 'alert');

  // painel de edição
  fireEvent.click(screen.getByRole('button', { name: 'Detalhes de Tarefa A' }));
  fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
  const painel = screen.getByRole('region', { name: 'Detalhes de Tarefa A' });
  expect(slot(within(painel).getByLabelText('Título'))).toBe('input');
  expect(slot(within(painel).getByLabelText('Data planejada'))).toBe('input');
  expect(slot(within(painel).getByLabelText('Importância'))).toBe('select');
  const descricao = within(painel).getByLabelText('Descrição');
  expect(descricao.tagName).toBe('TEXTAREA');
  expect(slot(descricao)).toBe('textarea');
  expect(descricao).toHaveAttribute('aria-describedby');
  fireEvent.change(within(painel).getByLabelText('Título'), { target: { value: '' } });
  fireEvent.click(within(painel).getByRole('button', { name: 'Salvar' }));
  const tituloEdicao = within(painel).getByLabelText('Título');
  await waitFor(() => expect(tituloEdicao).toHaveAttribute('aria-invalid', 'true'));
  expect(document.getElementById(tituloEdicao.getAttribute('aria-describedby')!)).toHaveAttribute('role', 'alert');
});

it('CA-5: a caixa da tarefa é um input checkbox nativo do Checkbox, com o título como nome, focável e marcada por clique', async () => {
  api([todo(1, 'Tarefa A')]);
  render(<TodosPanel />);
  const caixa = await screen.findByRole('checkbox', { name: 'Tarefa A' });
  expect(caixa.tagName).toBe('INPUT');
  expect(caixa).toHaveAttribute('type', 'checkbox');
  expect(slot(caixa)).toBe('checkbox');
  expect(caixa.closest('.todo-item')).not.toBeNull();
  expect(caixa).not.toBeChecked();
  fireEvent.click(caixa);
  await waitFor(() => expect(caixa).toBeChecked());
  // O Espaço é a ativação nativa do input (o jsdom não a simula; o e2e de teclado cobre): aqui o foco chega nele.
  caixa.focus();
  expect(caixa).toHaveFocus();
  expect(caixa).not.toHaveAttribute('tabindex', '-1');
  fireEvent.click(caixa);
  await waitFor(() => expect(caixa).not.toBeChecked());
});

it('CA-6: o aviso de exclusão é status, o erro é alert e as confirmações são alertdialog inline, todos Alert', async () => {
  api([todo(1, 'Tarefa A'), todo(2, 'Tarefa B')], { restoreFails: true });
  render(<TodosPanel />);
  await screen.findByRole('button', { name: 'Detalhes de Tarefa A' });

  // confirmação de exclusão: inline, nada fica inert nem aria-hidden
  fireEvent.click(screen.getByRole('button', { name: 'Excluir Tarefa A' }));
  const exclusao = screen.getByRole('alertdialog', { name: 'Excluir esta tarefa?' });
  expect(slot(exclusao)).toBe('alert');
  expect(exclusao.closest('.todo-item')).not.toBeNull();
  expect(document.querySelectorAll('[inert]')).toHaveLength(0);
  expect(document.querySelectorAll('.todo-item[aria-hidden], main[aria-hidden], body > [aria-hidden="true"]')).toHaveLength(0);
  expect(exclusao.closest('[aria-hidden="true"]')).toBeNull();
  expect(exclusao).not.toHaveAttribute('aria-modal');

  fireEvent.click(within(exclusao).getByRole('button', { name: 'Excluir' }));
  const status = (await screen.findAllByRole('status')).find((item) => item.textContent?.includes('Tarefa excluída.'))!;
  expect(slot(status)).toBe('alert');

  // falha ao desfazer: alert
  fireEvent.click(within(status).getByRole('button', { name: 'Desfazer' }));
  const erro = await within(status).findByRole('alert');
  expect(slot(erro)).toBe('alert');

  // descarte com edição suja
  fireEvent.click(screen.getByRole('button', { name: 'Detalhes de Tarefa B' }));
  fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
  const painel = screen.getByRole('region', { name: 'Detalhes de Tarefa B' });
  fireEvent.change(within(painel).getByLabelText('Título'), { target: { value: 'Outro' } });
  fireEvent.click(screen.getByRole('button', { name: 'Detalhes de Tarefa B' }));
  const descarte = within(painel).getByRole('alertdialog', { name: 'Descartar alterações?' });
  expect(slot(descarte)).toBe('alert');
  expect(document.querySelectorAll('[inert]')).toHaveLength(0);
  expect(screen.getByRole('checkbox', { name: 'Tarefa B' })).toBeVisible();
});

it('CA-7: os gatilhos dos menus são Button e o painel vem logo depois do gatilho', async () => {
  api([todo(1, 'Tarefa A')]);
  render(<TodosPanel />);
  await screen.findByRole('button', { name: 'Detalhes de Tarefa A' });
  for (const nome of [/^Mês e ano/, 'Filtros']) {
    const gatilho = screen.getByRole('button', { name: nome });
    expect(slot(gatilho)).toBe('button');
    fireEvent.click(gatilho);
    expect(gatilho).toHaveAttribute('aria-expanded', 'true');
    expect(gatilho.nextElementSibling).toHaveAttribute('id', gatilho.getAttribute('aria-controls'));
    fireEvent.keyDown(gatilho.nextElementSibling!, { key: 'Escape' });
    expect(gatilho).toHaveFocus();
    expect(gatilho).toHaveAttribute('aria-expanded', 'false');
  }
});

it('CA-8: apertar e mover o ponteiro sobre o seletor de importância não abre a ficha nem remaneja', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 0, 1, 12));
  try {
    api([todo(1, 'Tarefa A', { plannedDate: '2026-01-01' })]);
    const { container } = render(<TodosPanel />);
    const select = await screen.findByRole('combobox', { name: 'Importância de Tarefa A' });
    const item = select.closest('li')!;
    const faixa = screen.getByRole('group', { name: 'Faixa de dias' });
    const destino = within(faixa).getByRole('button', { name: /02\/01/ });
    let alvo: Element | null = select;
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, writable: true, value: () => alvo });

    const patches = () => vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === 'PATCH');
    const conferir = () => {
      expect(container.querySelector('.todo-drag-chip')).toBeNull();
      expect(item).not.toHaveAttribute('data-dragging');
      expect(patches()).toHaveLength(0);
    };
    fireEvent.pointerDown(select, { pointerId: 1, button: 0, clientX: 20, clientY: 20, pointerType: 'mouse' });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 40, clientY: 35, pointerType: 'mouse' });
    alvo = destino;
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 220, clientY: 60, pointerType: 'mouse' });
    conferir();
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 220, clientY: 60, pointerType: 'mouse' });
    conferir();
  } finally {
    vi.useRealTimers();
    Reflect.deleteProperty(document, 'elementFromPoint');
  }
});

it('CA-1: o Button vira type="button" por padrão e mantém o type informado', () => {
  render(
    <>
      <Button>Padrão</Button>
      <Button type="submit">Enviar</Button>
    </>,
  );
  expect(screen.getByRole('button', { name: 'Padrão' })).toHaveAttribute('type', 'button');
  expect(screen.getByRole('button', { name: 'Enviar' })).toHaveAttribute('type', 'submit');
});
