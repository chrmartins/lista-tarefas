import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render } from '@/test-utils';
import { TodosPanel } from '../todos-panel';

// Quinta-feira, 01/01/2026: a semana vai de segunda 29/12/2025 a domingo 04/01/2026.

function todo(id: number, title: string, plannedDate: string, options: Partial<Todo> = {}): Todo {
  return {
    id,
    title,
    done: false,
    createdAt: `${plannedDate}T12:00:00.000Z`,
    plannedDate,
    priority: 'media',
    ...options,
  };
}

type PatchCall = { id: number; body: Record<string, unknown> };

function api(records: Todo[], patchResponse?: (call: PatchCall) => Promise<Response> | undefined) {
  const patches: PatchCall[] = [];
  const posts: unknown[] = [];
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (init?.method === 'POST') {
      posts.push(JSON.parse(init.body as string));
      return Promise.resolve(new Response(null, { status: 500 }));
    }
    if (init?.method === 'PATCH') {
      const id = Number(url.pathname.split('/').at(-1));
      const call = { id, body: JSON.parse(init.body as string) as Record<string, unknown> };
      patches.push(call);
      const custom = patchResponse?.(call);
      if (custom) return custom;
      const task = records.find((item) => item.id === id);
      if (!task) return Promise.resolve(new Response(null, { status: 404 }));
      Object.assign(task, call.body);
      return Promise.resolve(Response.json({ ...task }));
    }
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    if (!from || !to) return Promise.resolve(Response.json(records.map((item) => ({ ...item }))));
    return Promise.resolve(
      Response.json(records.filter((item) => item.plannedDate >= from && item.plannedDate <= to).map((item) => ({ ...item }))),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return { patches, posts, fetchMock };
}

async function settle() {
  await act(async () => {
    for (let index = 0; index < 6; index++) await Promise.resolve();
  });
}

function strip() {
  return within(screen.getByRole('group', { name: 'Faixa de dias' }));
}

function stripDay(iso: string) {
  return strip().getByRole('button', { name: new RegExp(iso.split('-').reverse().join('/')) });
}

function weekColumn(iso: string) {
  return screen.getByRole('region', { name: new RegExp(`${iso.split('-').reverse().join('/')}$`) });
}

let hoveredElement: Element | null = null;

function setPointTarget(element: Element | null) {
  hoveredElement = element;
  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    writable: true,
    value: () => hoveredElement,
  });
}

function dragAndDrop(source: HTMLElement, target: HTMLElement | null) {
  setPointTarget(source);
  fireEvent.pointerDown(source, { pointerId: 1, button: 0, clientX: 20, clientY: 20, pointerType: 'mouse' });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 40, clientY: 35, pointerType: 'mouse' });
  setPointTarget(target);
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 220, clientY: 60, pointerType: 'mouse' });
  fireEvent.pointerUp(window, { pointerId: 1, clientX: 220, clientY: 60, pointerType: 'mouse' });
  setPointTarget(null);
}

beforeEach(() => {
  hoveredElement = null;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 0, 1, 12));
});

afterEach(() => {
  cleanup();
  hoveredElement = null;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('Dia: exibe ficha compacta com destino ao vivo, reserva o slot na lista e remaneja sem copiar mantendo o dia aberto', async () => {
  const { patches, posts } = api([
    todo(1, 'Remanejar alta', '2026-01-01', { priority: 'alta' }),
    todo(2, 'Fica na quinta', '2026-01-01'),
  ]);
  const { container } = render(<TodosPanel includeOverdue />);
  await settle();

  const item = screen.getByText('Remanejar alta', { selector: 'li' });
  const quinta = stripDay('2026-01-01');
  const sexta = stripDay('2026-01-02');
  expect(item).toHaveAttribute('data-draggable', 'true');

  // Abre os detalhes em leitura antes de arrastar: ao sair do dia, o painel fecha.
  fireEvent.click(screen.getByRole('button', { name: 'Detalhes de Remanejar alta' }));
  expect(screen.getByRole('region', { name: 'Detalhes de Remanejar alta' })).toBeInTheDocument();

  // Movimento abaixo de 6 px não inicia o arrasto nem cria a ficha.
  setPointTarget(item);
  fireEvent.pointerDown(item, { pointerId: 1, button: 0, clientX: 20, clientY: 20, pointerType: 'mouse' });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 23, clientY: 22, pointerType: 'mouse' });
  expect(container.querySelector('.todo-drag-chip')).toBeNull();

  // Ao cruzar o limiar, nasce a ficha compacta com título, ▲ e instrução inicial, e a linha vira slot reservado.
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 40, clientY: 35, pointerType: 'mouse' });
  const chip = container.querySelector('.todo-drag-chip')!;
  expect(chip).not.toBeNull();
  expect(chip).toHaveTextContent('▲');
  expect(chip).toHaveTextContent('Remanejar alta');
  expect(chip).toHaveTextContent('Arraste até outro dia');
  expect(item).toHaveAttribute('data-dragging', 'true');
  expect(sexta).toHaveAttribute('data-drop-target', 'true');
  expect(quinta).not.toHaveAttribute('data-drop-target');

  // Passar sobre a sexta-feira (02/01/2026) atualiza a ficha ao vivo para "→ sex, 02/01" e destaca o dia.
  setPointTarget(sexta.querySelector('span'));
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 240, clientY: 50, pointerType: 'mouse' });
  expect(chip).toHaveAttribute('data-has-target', 'true');
  expect(chip).toHaveTextContent('→ sex, 02/01');
  expect(sexta).toHaveAttribute('data-drop-over', 'true');

  // Passar sobre o próprio dia original remove o alvo da ficha.
  setPointTarget(quinta);
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 180, clientY: 50, pointerType: 'mouse' });
  expect(chip).not.toHaveAttribute('data-has-target');
  expect(chip).toHaveTextContent('Arraste até outro dia');
  expect(sexta).not.toHaveAttribute('data-drop-over');

  // Soltar na sexta-feira envia um único PATCH (sem POST) e encerra o estado de arrasto.
  setPointTarget(sexta);
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 240, clientY: 50, pointerType: 'mouse' });
  fireEvent.pointerUp(window, { pointerId: 1, clientX: 240, clientY: 50, pointerType: 'mouse' });

  await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Remanejar alta' })).not.toBeInTheDocument());
  expect(container.querySelector('.todo-drag-chip')).toBeNull();
  expect(patches).toEqual([{ id: 1, body: { plannedDate: '2026-01-02' } }]);
  expect(posts).toHaveLength(0);

  // Permanece na quinta-feira aberta com a outra tarefa intacta e sem painel órfão.
  expect(stripDay('2026-01-01')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('checkbox', { name: 'Fica na quinta' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Detalhes de Remanejar alta' })).not.toBeInTheDocument();

  // Faixa de dias reflete a transferência da tarefa de alta importância na hora.
  expect(stripDay('2026-01-01')).toHaveAccessibleName('quinta-feira, 01/01/2026: 1 tarefa');
  expect(stripDay('2026-01-02')).toHaveAccessibleName(
    'sexta-feira, 02/01/2026: 1 tarefa, com tarefa de alta importância pendente',
  );

  // Ao abrir a sexta, a tarefa está lá; ela foi remanejada e não copiada.
  fireEvent.click(stripDay('2026-01-02'));
  await settle();
  expect(screen.getByRole('checkbox', { name: 'Remanejar alta' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Fica na quinta' })).not.toBeInTheDocument();
});

it('cancela o arrasto ao apertar Esc ou soltar fora de um dia válido, devolvendo a tarefa sem chamar a API', async () => {
  const { patches } = api([todo(1, 'Cancelar arrasto', '2026-01-01')]);
  const { container } = render(<TodosPanel />);
  await settle();

  const item = screen.getByText('Cancelar arrasto', { selector: 'li' });
  const sexta = stripDay('2026-01-02');

  // Inicia o arrasto até a sexta e aperta Esc: cancela sem PATCH.
  setPointTarget(item);
  fireEvent.pointerDown(item, { pointerId: 1, button: 0, clientX: 20, clientY: 20, pointerType: 'mouse' });
  setPointTarget(sexta);
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 200, clientY: 50, pointerType: 'mouse' });
  expect(container.querySelector('.todo-drag-chip')).toHaveTextContent('→ sex, 02/01');

  fireEvent.keyDown(window, { key: 'Escape' });
  expect(container.querySelector('.todo-drag-chip')).toBeNull();
  expect(item).not.toHaveAttribute('data-dragging');
  expect(patches).toHaveLength(0);

  // Soltar fora de qualquer dia também cancela sem PATCH.
  dragAndDrop(item, document.body);
  await settle();
  expect(container.querySelector('.todo-drag-chip')).toBeNull();
  expect(item).not.toHaveAttribute('data-dragging');
  expect(patches).toHaveLength(0);
  expect(screen.getByRole('checkbox', { name: 'Cancelar arrasto' })).toBeInTheDocument();
});

it('Dia: permite arrastar uma tarefa atrasada para o próprio dia aberto (hoje) e ignora soltar na data original', async () => {
  const { patches } = api([todo(1, 'Atrasada de terça', '2025-12-30')]);
  render(<TodosPanel includeOverdue />);
  await settle();

  const item = screen.getByText('Atrasada de terça', { selector: 'li' });
  expect(screen.getByText('Atrasada desde ter, 30/12/2025')).toBeInTheDocument();

  // Soltar na própria terça-feira original (30/12/2025) não envia requisição.
  dragAndDrop(item, stripDay('2025-12-30'));
  await settle();
  expect(patches).toHaveLength(0);

  // Soltar em hoje (01/01/2026, dia aberto) remaneja para hoje e remove o selo de atraso.
  dragAndDrop(item, stripDay('2026-01-01'));
  await waitFor(() => expect(screen.queryByText('Atrasada desde ter, 30/12/2025')).not.toBeInTheDocument());
  expect(patches).toEqual([{ id: 1, body: { plannedDate: '2026-01-01' } }]);
  expect(screen.getByRole('checkbox', { name: 'Atrasada de terça' })).toBeInTheDocument();
  expect(stripDay('2025-12-30')).toHaveAccessibleName('terça-feira, 30/12/2025: 0 tarefas');
  expect(stripDay('2026-01-01')).toHaveAccessibleName('quinta-feira, 01/01/2026: 1 tarefa');
});

it('Semana: arrasta tarefa entre colunas, remove origem e projeção de atraso e ordena no destino', async () => {
  const { patches, posts } = api([
    todo(1, 'De quarta', '2025-12-31', { priority: 'alta' }),
    todo(2, 'Já na sexta', '2026-01-02', { priority: 'baixa' }),
  ]);
  render(<TodosPanel includeOverdue />);
  fireEvent.click(screen.getByRole('button', { name: /^Semana$/ }));
  await settle();

  const quarta = within(weekColumn('2025-12-31'));
  const hoje = within(weekColumn('2026-01-01'));
  const sextaCol = weekColumn('2026-01-02');
  const sexta = within(sextaCol);
  const sabadoCol = weekColumn('2026-01-03');
  const sabado = within(sabadoCol);

  expect(quarta.getByRole('checkbox', { name: 'De quarta' })).toBeInTheDocument();
  expect(hoje.getByRole('checkbox', { name: 'De quarta' })).toBeInTheDocument();
  expect(sabado.getByText('Sem tarefas')).toBeInTheDocument();

  // Soltar na própria coluna de origem é ignorado.
  const origemItem = quarta.getByText('De quarta', { selector: 'li' });
  dragAndDrop(origemItem, weekColumn('2025-12-31'));
  await settle();
  expect(patches).toHaveLength(0);

  // Arrasta para sexta-feira: sai de quarta e da projeção de hoje, entrando antes da baixa na sexta.
  dragAndDrop(origemItem, sextaCol);
  await waitFor(() => expect(quarta.queryByRole('checkbox', { name: 'De quarta' })).not.toBeInTheDocument());
  expect(hoje.queryByRole('checkbox', { name: 'De quarta' })).not.toBeInTheDocument();
  expect(sexta.getAllByRole('checkbox').map((el) => el.getAttribute('aria-label'))).toEqual(['De quarta', 'Já na sexta']);
  expect(patches).toEqual([{ id: 1, body: { plannedDate: '2026-01-02' } }]);
  expect(posts).toHaveLength(0);

  // Arrasta agora para sábado (coluna vazia com "Sem tarefas").
  dragAndDrop(sexta.getByText('De quarta', { selector: 'li' }), sabadoCol);
  await waitFor(() => expect(sabado.getByRole('checkbox', { name: 'De quarta' })).toBeInTheDocument());
  expect(sabado.queryByText('Sem tarefas')).not.toBeInTheDocument();
  expect(sexta.queryByRole('checkbox', { name: 'De quarta' })).not.toBeInTheDocument();
});

it('ignora toque (celular), campos internos, edição suja e PATCH já em voo', async () => {
  let resolvePatch!: (response: Response) => void;
  const { patches } = api(
    [todo(1, 'Protegida', '2026-01-01'), todo(2, 'Em voo', '2026-01-01')],
    (call) => (call.id === 2 ? new Promise<Response>((resolve) => { resolvePatch = resolve; }) : undefined),
  );
  const { container } = render(<TodosPanel />);
  await settle();

  const linhaProtegida = screen.getByText('Protegida', { selector: 'li' });
  const sexta = stripDay('2026-01-02');

  // Toque não intercepta a lista (preserva rolagem nativa no celular).
  fireEvent.pointerDown(linhaProtegida, { pointerId: 1, button: 0, clientX: 20, clientY: 20, pointerType: 'touch' });
  setPointTarget(sexta);
  fireEvent.pointerMove(window, { pointerId: 1, clientX: 200, clientY: 60, pointerType: 'touch' });
  expect(container.querySelector('.todo-drag-chip')).toBeNull();
  fireEvent.pointerUp(window, { pointerId: 1, clientX: 200, clientY: 60, pointerType: 'touch' });

  // Iniciar sobre checkbox ou select não abre ficha de arrasto.
  const checkbox = screen.getByRole('checkbox', { name: 'Protegida' });
  fireEvent.pointerDown(checkbox, { pointerId: 2, button: 0, clientX: 20, clientY: 20, pointerType: 'mouse' });
  fireEvent.pointerMove(window, { pointerId: 2, clientX: 200, clientY: 60, pointerType: 'mouse' });
  expect(container.querySelector('.todo-drag-chip')).toBeNull();
  fireEvent.pointerUp(window, { pointerId: 2, clientX: 200, clientY: 60, pointerType: 'mouse' });

  // Com edição suja aberta na tarefa, o arrasto da linha também é bloqueado.
  fireEvent.click(screen.getByRole('button', { name: 'Detalhes de Protegida' }));
  const painel = screen.getByRole('region', { name: 'Detalhes de Protegida' });
  fireEvent.click(within(painel).getByRole('button', { name: 'Editar' }));
  fireEvent.change(within(painel).getByLabelText('Descrição'), { target: { value: 'Rascunho não salvo' } });

  dragAndDrop(linhaProtegida, sexta);
  expect(patches).toHaveLength(0);

  // Enquanto o PATCH de outra tarefa está em voo, ela perde data-draggable e não aceita novo envio.
  const linhaEmVoo = screen.getByText('Em voo', { selector: 'li' });
  dragAndDrop(linhaEmVoo, sexta);
  await waitFor(() => expect(linhaEmVoo).not.toHaveAttribute('data-draggable'));
  expect(patches).toHaveLength(1);

  resolvePatch(Response.json(todo(2, 'Em voo', '2026-01-02')));
  await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Em voo' })).not.toBeInTheDocument());
});

it('exibe erro visível e mantém a tarefa no dia original quando o servidor falha ao remanejar', async () => {
  let fail = true;
  api([todo(1, 'Vai falhar', '2026-01-01')], () =>
    fail ? Promise.resolve(Response.json({ message: 'Data indisponível' }, { status: 400 })) : undefined,
  );
  render(<TodosPanel />);
  await settle();

  const item = screen.getByText('Vai falhar', { selector: 'li' });
  dragAndDrop(item, stripDay('2026-01-02'));

  expect(await screen.findByRole('alert')).toHaveTextContent('Data indisponível');
  expect(screen.getByRole('checkbox', { name: 'Vai falhar' })).toBeInTheDocument();
  expect(stripDay('2026-01-01')).toHaveAccessibleName('quinta-feira, 01/01/2026: 1 tarefa');
  expect(stripDay('2026-01-02')).toHaveAccessibleName('sexta-feira, 02/01/2026: 0 tarefas');

  // Nova tentativa sucede e limpa o erro.
  fail = false;
  dragAndDrop(screen.getByText('Vai falhar', { selector: 'li' }), stripDay('2026-01-02'));
  await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Vai falhar' })).not.toBeInTheDocument());
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
