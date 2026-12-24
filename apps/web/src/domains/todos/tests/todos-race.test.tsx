import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { render, withoutWeekStrip } from '@/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { TodosPanel } from '../todos-panel';

/**
 * Testes de aceite da issue #22: corrida entre o GET inicial e o POST, mais os
 * itens da #21 que mexem nessa corrida (response.ok antes de json(), reconciliar
 * pelo id e travar o envio duplo). Só o comportamento visível: nada aqui olha
 * para o estado interno do hook.
 */

const LOADING = 'Carregando tarefas…';
const LOAD_ERROR = 'Não foi possível carregar as tarefas.';

const todo = (id: number, title: string): Todo => ({ id, title, done: false, createdAt: '2026-01-01T00:00:00.000Z', plannedDate: '2026-01-01', priority: 'media' });

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => (resolve = res));
  return { promise, resolve };
}

type Api = {
  /** Resposta do GET inicial (pode ficar pendente de propósito). */
  get: () => Promise<Response>;
  /** Resposta do POST; recebe o title enviado e o número do POST (1, 2, …). */
  post?: (title: string, n: number) => Promise<Response>;
};

function mockApi({ get, post = () => Promise.reject(new Error('sem POST')) }: Api) {
  let posts = 0;
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method !== 'POST') return get();
    posts += 1;
    const { title } = JSON.parse(init.body as string) as { title: string };
    return post(title, posts);
  });
  vi.stubGlobal('fetch', withoutWeekStrip(fetchMock));
  return { posts: () => posts };
}

/** Cria a tarefa `id` com o title enviado (201), como a api faria. */
const created = (id: number) => (title: string) => Promise.resolve(Response.json(todo(id, title), { status: 201 }));

const titles = () => screen.queryAllByRole('listitem').map((item) => item.querySelector('[role="checkbox"]')?.getAttribute('aria-label'));

function submit(text: string) {
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('#22 — corrida entre o GET inicial e o POST', () => {
  it('critério 1: a tarefa criada enquanto o GET carrega continua na lista depois do GET', async () => {
    const get = deferred<Response>();
    mockApi({ get: () => get.promise, post: created(10) });
    render(<TodosPanel />);
    expect(screen.getByText(LOADING)).toBeInTheDocument();

    submit('Nova');
    expect(await screen.findByText('Nova')).toBeInTheDocument();

    get.resolve(Response.json([todo(1, 'A'), todo(2, 'B')]));
    await waitFor(() => expect(screen.queryByText(LOADING)).not.toBeInTheDocument());

    // servidor primeiro, depois as da sessão que ainda não vieram nele; sem repetir nem reordenar
    expect(titles()).toEqual(['A', 'B', 'Nova']);
  });

  it('critério 2: se o GET já traz a tarefa criada na sessão (mesmo id), ela aparece uma vez só', async () => {
    // Guarda contra a correção ingênua (só anexar as da sessão): hoje já passa, e deve continuar passando.
    const get = deferred<Response>();
    mockApi({ get: () => get.promise, post: created(7) });
    render(<TodosPanel />);

    submit('Nova');
    await screen.findByText('Nova');

    get.resolve(Response.json([todo(1, 'A'), todo(7, 'Nova')]));
    await waitFor(() => expect(screen.queryByText(LOADING)).not.toBeInTheDocument());

    expect(titles()).toEqual(['A', 'Nova']);
  });

  it('critério 2: reconcilia pelo id — repetida vem do servidor, a que o GET ainda não conhece fica', async () => {
    const get = deferred<Response>();
    mockApi({ get: () => get.promise, post: (title, n) => created(6 + n)(title) });
    render(<TodosPanel />);

    submit('Primeira');
    await screen.findByText('Primeira');
    submit('Segunda');
    await screen.findByText('Segunda');

    // o GET foi atendido entre os dois POSTs: conhece a Primeira (id 7), não a Segunda (id 8)
    get.resolve(Response.json([todo(1, 'A'), todo(7, 'Primeira')]));
    await waitFor(() => expect(screen.queryByText(LOADING)).not.toBeInTheDocument());

    expect(titles()).toEqual(['A', 'Primeira', 'Segunda']);
  });

  it('ordem inversa: o GET traz a tarefa antes da resposta do POST chegar e ela aparece uma vez só', async () => {
    const post = deferred<Response>();
    mockApi({ get: () => Promise.resolve(Response.json([todo(1, 'A'), todo(10, 'Nova')])), post: () => post.promise });
    render(<TodosPanel />);
    await waitFor(() => expect(screen.queryByText(LOADING)).not.toBeInTheDocument());

    submit('Nova');
    post.resolve(Response.json(todo(10, 'Nova'), { status: 201 }));
    await waitFor(() => expect(screen.getByLabelText('Nova tarefa')).toHaveValue(''));

    expect(titles()).toEqual(['A', 'Nova']);
  });

  it('CA-4: reconcilia por id quando o POST começa durante o GET e confirma depois dele', async () => {
    const get = deferred<Response>();
    const post = deferred<Response>();
    const { posts } = mockApi({ get: () => get.promise, post: () => post.promise });
    const mounted = render(<TodosPanel />);
    expect(screen.getByText(LOADING)).toBeInTheDocument();

    submit('Nova');
    expect(posts()).toBe(1);
    expect(screen.getByText(LOADING)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Adicionar' })).toBeDisabled();

    // O GET já conhece o id confirmado pelo POST.
    get.resolve(Response.json([todo(1, 'A'), todo(10, 'Nova'), todo(11, 'Nova'), todo(2, 'B')]));
    await waitFor(() => expect(screen.queryByText(LOADING)).not.toBeInTheDocument());
    expect(titles()).toEqual(['A', 'Nova', 'Nova', 'B']);
    expect(screen.getByRole('button', { name: 'Adicionar' })).toBeDisabled();

    post.resolve(Response.json(todo(10, 'Nova'), { status: 201 }));
    await waitFor(() => expect(screen.getByLabelText('Nova tarefa')).toHaveValue(''));
    expect(titles()).toEqual(['A', 'Nova', 'Nova', 'B']);
    expect(posts()).toBe(1);

    mounted.unmount();
    const otherGet = deferred<Response>();
    const otherPost = deferred<Response>();
    const otherApi = mockApi({ get: () => otherGet.promise, post: () => otherPost.promise });
    render(<TodosPanel />);
    expect(screen.getByText(LOADING)).toBeInTheDocument();

    submit('Nova');
    expect(otherApi.posts()).toBe(1);
    expect(screen.getByText(LOADING)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Adicionar' })).toBeDisabled();

    // O GET conhece um homônimo, mas não o id da tarefa do POST.
    otherGet.resolve(Response.json([todo(1, 'A'), todo(11, 'Nova'), todo(2, 'B')]));
    await waitFor(() => expect(screen.queryByText(LOADING)).not.toBeInTheDocument());
    expect(titles()).toEqual(['A', 'Nova', 'B']);
    expect(screen.getByRole('button', { name: 'Adicionar' })).toBeDisabled();

    otherPost.resolve(Response.json(todo(10, 'Nova'), { status: 201 }));
    await waitFor(() => expect(screen.getByLabelText('Nova tarefa')).toHaveValue(''));
    expect(titles()).toEqual(['A', 'Nova', 'B', 'Nova']);
    expect(otherApi.posts()).toBe(1);
  });
});

describe('#21 — GET pendente × POST bem-sucedido', () => {
  const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

  it('com o GET pendente, uma tarefa criada fica na tela e o GET que falha 3×503 depois não mostra o erro de carga', async () => {
    vi.useFakeTimers();
    const first = deferred<Response>();
    let gets = 0;
    mockApi({
      get: () => (++gets === 1 ? first.promise : Promise.resolve(new Response(null, { status: 503 }))),
      post: created(10),
    });
    render(<TodosPanel />);
    expect(screen.getByText(LOADING)).toBeInTheDocument();

    submit('Nova');
    await advance(0);
    expect(titles()).toEqual(['Nova']);

    first.resolve(new Response(null, { status: 503 }));
    await advance(0);
    await advance(1000);
    await advance(2000);

    expect(gets).toBe(3);
    expect(screen.queryByText(LOAD_ERROR)).not.toBeInTheDocument();
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    expect(titles()).toEqual(['Nova']);
  });

  it('sem POST, as três falhas do GET continuam mostrando o erro de carga', async () => {
    vi.useFakeTimers();
    mockApi({ get: () => Promise.resolve(new Response(null, { status: 503 })) });
    render(<TodosPanel />);
    await advance(0);
    await advance(1000);
    await advance(2000);

    expect(screen.getByText(LOAD_ERROR)).toBeInTheDocument();
  });
});

describe('#22 — envio duplo', () => {
  async function renderReady() {
    const gate = deferred<void>();
    const api = mockApi({
      get: () => Promise.resolve(Response.json([])),
      post: (title) => gate.promise.then(() => Response.json(todo(1, title), { status: 201 })),
    });
    render(<TodosPanel />);
    await screen.findByText('Nenhuma tarefa ainda');
    fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Uma vez' } });
    return { ...api, release: gate.resolve };
  }

  it('critério 3: Enter duplo antes da tela atualizar faz um único POST', async () => {
    const { posts, release } = await renderReady();
    const form = screen.getByLabelText('Nova tarefa').closest('form')!;

    // dois envios no mesmo lote: o re-render que desabilita o botão ainda não aconteceu
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    expect(posts()).toBe(1);

    release();
    expect(await screen.findByRole('listitem')).toHaveTextContent('Uma vez');
    expect(posts()).toBe(1);
    expect(titles()).toEqual(['Uma vez']);
  });

  it('critério 3: clique duplo em "Adicionar" antes da tela atualizar faz um único POST', async () => {
    const { posts, release } = await renderReady();
    const button = screen.getByRole('button', { name: 'Adicionar' });

    act(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    });
    expect(posts()).toBe(1);

    release();
    expect(await screen.findByRole('listitem')).toHaveTextContent('Uma vez');
    expect(posts()).toBe(1);
    expect(titles()).toEqual(['Uma vez']);
  });

  it('a trava é liberada quando o envio falha: dá para tentar de novo', async () => {
    // Guarda contra uma trava que nunca solta (risco da #22): hoje já passa, e deve continuar passando.
    const { posts } = mockApi({
      get: () => Promise.resolve(Response.json([])),
      post: (title, n) => (n === 1 ? Promise.reject(new TypeError('fetch failed')) : created(1)(title)),
    });
    render(<TodosPanel />);
    await screen.findByText('Nenhuma tarefa ainda');

    submit('Tentar de novo');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível adicionar a tarefa');

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    expect(await screen.findByRole('listitem')).toHaveTextContent('Tentar de novo');
    expect(posts()).toBe(2);
  });
});

describe('#22 — GET inicial com erro HTTP', () => {
  it('critério 4: GET 500 com corpo que não é JSON mostra o erro de carga sem ler o corpo nem poluir o console', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = new Response('<html>Internal Server Error</html>', {
      status: 500,
      headers: { 'Content-Type': 'text/html' },
    });
    // Comportamento visível (alerta) hoje já aparece; o que ainda falha é o critério literal:
    // response.ok é checado ANTES de response.json(), então o corpo de um erro HTTP nem é lido.
    const readBody = vi.spyOn(response, 'json');
    vi.useFakeTimers();
    // 5xx é repetido (3 tentativas, esperas de 1 s e 2 s); cada tentativa recebe a mesma resposta.
    mockApi({ get: () => Promise.resolve(response) });

    render(<TodosPanel />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(screen.getByRole('alert')).toHaveTextContent(LOAD_ERROR);
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(readBody).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });
});
