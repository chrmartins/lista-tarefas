import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { render } from '../../test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { TodosPanel } from './todos-panel';

// Testes leves do TESTE-2: provam a lógica que liga skeleton, ilustrações e
// animações (as classes que o CSS anima), sem medir estilo no navegador.
// O movimento em si (duração, curva) se confere a olho com `pnpm test:qa`.

const LOAD_ERROR = 'Não foi possível carregar as tarefas.';

const todo = (id: number, title: string, done = false): Todo => ({
  id, title, done, createdAt: '2026-01-01T00:00:00.000Z', plannedDate: '2026-01-01', priority: 'media',
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => { resolve = res; });
  return { promise, resolve };
}

/** API falsa: GET devolve `initial` (ou a promessa dada), POST cria, PATCH confirma. */
function mockApi(
  initial: Todo[],
  options: { get?: Promise<Response>; patch?: Promise<void> } = {},
) {
  let nextId = 100;
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (!init?.method || init.method === 'GET') return options.get ?? Response.json(initial);
    const body = JSON.parse(init.body as string) as { title?: string; done?: boolean };
    if (init.method === 'POST') return Response.json(todo(nextId++, body.title!), { status: 201 });
    await options.patch;
    const id = Number(url.split('/').pop());
    return Response.json({ ...initial.find((item) => item.id === id)!, done: body.done });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const item = (title: string) => screen.getByText(title, { selector: 'li' });
const skeleton = () => document.querySelector('.todo-skeleton');
const illustrations = () => document.querySelectorAll('svg.empty-art');

// Fim de uma animação CSS. O jsdom não tem AnimationEvent, e o React escuta
// `animationend` ou `webkitAnimationEnd` conforme o ambiente: dispara os dois.
function fimDaAnimacao(element: HTMLElement, animationName: string) {
  for (const type of ['animationend', 'webkitAnimationEnd']) {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, 'animationName', { value: animationName });
    act(() => {
      element.dispatchEvent(event);
    });
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('estados e animações da lista (TESTE-2)', () => {
  it('CA-4: mostra skeleton e texto acessível enquanto o GET carrega, com o formulário utilizável, e troca pelo resultado', async () => {
    const get = deferred<Response>();
    mockApi([], { get: get.promise });
    render(<TodosPanel />);

    expect(skeleton()).toBeInTheDocument();
    expect(skeleton()).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('status', { name: 'Carregando tarefas' })).toBeInTheDocument();
    const input = screen.getByLabelText('Nova tarefa');
    fireEvent.change(input, { target: { value: 'Durante o carregamento' } });
    expect(input).toHaveValue('Durante o carregamento');
    expect(screen.getByRole('button', { name: 'Adicionar' })).toBeEnabled();

    get.resolve(Response.json([todo(1, 'Carregada')]));
    expect(await screen.findByText('Carregada', { selector: 'li' })).toBeInTheDocument();
    expect(skeleton()).not.toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Carregando tarefas' })).not.toBeInTheDocument();
  });

  it('CA-4: troca o skeleton pelo erro quando o GET falha', async () => {
    const get = deferred<Response>();
    mockApi([], { get: get.promise });
    render(<TodosPanel />);
    expect(skeleton()).toBeInTheDocument();

    get.resolve(new Response(null, { status: 404 }));
    expect(await screen.findByText(LOAD_ERROR)).toBeInTheDocument();
    expect(skeleton()).not.toBeInTheDocument();
  });

  it('CA-5: mostra ilustração decorativa na lista vazia e no filtro sem resultado, e nenhuma no erro de carga', async () => {
    mockApi([]);
    const { unmount } = render(<TodosPanel />);
    expect(await screen.findByText('Nenhuma tarefa ainda')).toBeInTheDocument();
    expect(illustrations()).toHaveLength(1);
    expect(illustrations()[0]).toHaveAttribute('aria-hidden', 'true');
    unmount();

    mockApi([todo(1, 'Pendente')]);
    const filtered = render(<TodosPanel />);
    await screen.findByText('Pendente', { selector: 'li' });
    fireEvent.click(screen.getByRole('button', { name: 'Concluídas' }));
    expect(screen.getByText('Nenhuma tarefa corresponde ao filtro')).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
    expect(illustrations()).toHaveLength(1);
    filtered.unmount();

    mockApi([], { get: Promise.resolve(new Response(null, { status: 404 })) });
    render(<TodosPanel />);
    expect(await screen.findByText(LOAD_ERROR)).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
    expect(illustrations()).toHaveLength(0);
  });

  it('CA-6: só a tarefa criada pelo POST recebe a animação de entrada, que termina ao fim da animação', async () => {
    mockApi([todo(1, 'Já existia')]);
    render(<TodosPanel />);
    await screen.findByText('Já existia', { selector: 'li' });
    expect(item('Já existia')).not.toHaveClass('is-entering');

    fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Nova' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    await screen.findByText('Nova', { selector: 'li' });

    expect(screen.getAllByText('Nova', { selector: 'li' })).toHaveLength(1);
    expect(item('Nova')).toHaveClass('is-entering');
    expect(item('Já existia')).not.toHaveClass('is-entering');
    fimDaAnimacao(item('Nova'), 'todo-enter');
    await waitFor(() => expect(item('Nova')).not.toHaveClass('is-entering'));
  });

  it('CA-7: check e risco só depois do PATCH confirmado, e voltam ao reabrir', async () => {
    const patch = deferred<void>();
    mockApi([todo(1, 'Estudar')], { patch: patch.promise });
    render(<TodosPanel />);
    const checkbox = await screen.findByRole('checkbox', { name: 'Estudar' });

    fireEvent.click(checkbox);
    expect(checkbox).toBeDisabled();
    expect(checkbox).not.toBeChecked();
    expect(item('Estudar')).not.toHaveClass('is-done');

    patch.resolve();
    await waitFor(() => expect(checkbox).toBeChecked());
    expect(item('Estudar')).toHaveClass('is-done');

    fireEvent.click(checkbox);
    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(item('Estudar')).not.toHaveClass('is-done');
  });

  it('CA-8: ao filtrar, a tarefa que sai fica animando oculta e some no fim, restando só as corretas na ordem', async () => {
    mockApi([todo(1, 'A'), todo(2, 'B', true), todo(3, 'C')]);
    render(<TodosPanel />);
    await screen.findByText('A', { selector: 'li' });

    fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
    const group = screen.getByRole('group', { name: 'Filtrar tarefas' });
    expect(within(group).getByRole('button', { name: 'Pendentes', pressed: true })).toBeInTheDocument();

    const saindo = item('B');
    expect(saindo).toHaveClass('is-exiting');
    expect(saindo).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByRole('listitem').map((li) => li.querySelector('input')?.getAttribute('aria-label'))).toEqual(['A', 'C']);

    fimDaAnimacao(saindo, 'todo-exit');
    await waitFor(() => expect(screen.queryByText('B', { selector: 'li' })).not.toBeInTheDocument());
    expect(screen.getAllByRole('listitem').map((li) => li.querySelector('input')?.getAttribute('aria-label'))).toEqual(['A', 'C']);
  });
});
