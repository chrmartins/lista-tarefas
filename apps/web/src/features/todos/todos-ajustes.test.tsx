import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { render, withoutWeekStrip } from '../../test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TodosPanel } from './todos-panel';

const LOAD_ERROR = 'Não foi possível carregar as tarefas.';
const SUBMIT_ERROR = 'Não foi possível adicionar a tarefa. Tente novamente.';
const LOADING = 'Carregando tarefas…';
const valid = { id: 1, title: 'Nova', done: false, createdAt: '2026-01-01T00:00:00.000Z', plannedDate: '2026-01-01', priority: 'media' };

function submit() {
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Nova' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('#21 — recuperação do carregamento', () => {
  it('remove o erro de carga depois de criar uma tarefa com sucesso', async () => {
    vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) =>
      Promise.resolve(init?.method === 'POST'
        ? Response.json(valid, { status: 201 })
        : new Response(null, { status: 404 })),
    ));
    render(<TodosPanel />);
    expect(await screen.findByText(LOAD_ERROR)).toBeInTheDocument();

    submit();

    expect(await screen.findByText('Nova', { selector: 'li' })).toBeInTheDocument();
    expect(screen.queryByText(LOAD_ERROR)).not.toBeInTheDocument();
    expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
  });

  it.each(['rede', '5xx'])('repete o GET após falha de %s e se recupera', async (failure) => {
    vi.useFakeTimers();
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => failure === 'rede'
        ? Promise.reject(new TypeError('rede indisponível'))
        : Promise.resolve(new Response(null, { status: 503 })))
      .mockResolvedValueOnce(Response.json([valid]));
    vi.stubGlobal('fetch', withoutWeekStrip(fetchMock));
    render(<TodosPanel />);
    await advance(0);

    expect(screen.getByText(LOADING)).toBeInTheDocument();
    expect(screen.queryByText(LOAD_ERROR)).not.toBeInTheDocument();
    await advance(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Nova', { selector: 'li' })).toBeInTheDocument();
    expect(screen.queryByText(LOAD_ERROR)).not.toBeInTheDocument();
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
  });

  it.each(['rede', '5xx'])('após três falhas de %s mostra erro, com esperas de 1 s e 2 s', async (failure) => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => failure === 'rede'
      ? Promise.reject(new TypeError('rede indisponível'))
      : Promise.resolve(new Response(null, { status: 500 })));
    vi.stubGlobal('fetch', withoutWeekStrip(fetchMock));
    render(<TodosPanel />);
    await advance(0);

    expect(screen.getByText(LOADING)).toBeInTheDocument();
    await advance(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText(LOADING)).toBeInTheDocument();
    expect(screen.queryByText(LOAD_ERROR)).not.toBeInTheDocument();
    await advance(1999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await advance(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByText(LOAD_ERROR)).toBeInTheDocument();
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    await advance(10000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('recupera na terceira tentativa depois de falhas de rede e 5xx', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError('rede indisponível'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json([valid]));
    vi.stubGlobal('fetch', withoutWeekStrip(fetchMock));
    render(<TodosPanel />);
    await advance(0);
    await advance(1000);
    expect(screen.getByText(LOADING)).toBeInTheDocument();
    await advance(2000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByText('Nova', { selector: 'li' })).toBeInTheDocument();
    expect(screen.queryByText(LOAD_ERROR)).not.toBeInTheDocument();
  });

  it('não repete GET 4xx', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 403 }));
    vi.stubGlobal('fetch', withoutWeekStrip(fetchMock));
    render(<TodosPanel />);
    await advance(0);
    expect(screen.getByText(LOAD_ERROR)).toBeInTheDocument();
    await advance(10000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('desmontar cancela as tentativas pendentes', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('rede indisponível'));
    vi.stubGlobal('fetch', withoutWeekStrip(fetchMock));
    const { unmount } = render(<TodosPanel />);
    await advance(0);
    expect(screen.getByText(LOADING)).toBeInTheDocument();
    const signal = (fetchMock.mock.calls[0][1] as RequestInit).signal;
    unmount();
    expect(signal?.aborted).toBe(true);
    await advance(10000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('#21 — erros de envio', () => {
  it.each([
    ['4xx com texto', 400, JSON.stringify({ message: '  Título inválido  ' }), 'Título inválido'],
    ['5xx com texto', 500, JSON.stringify({ message: 'Detalhe interno' }), SUBMIT_ERROR],
    ['4xx com texto vazio', 400, JSON.stringify({ message: '' }), SUBMIT_ERROR],
    ['4xx com espaços', 400, JSON.stringify({ message: '   ' }), SUBMIT_ERROR],
    ['4xx sem message', 400, JSON.stringify({ error: 'Bad Request' }), SUBMIT_ERROR],
    ['4xx com corpo inválido', 400, '<html>erro</html>', SUBMIT_ERROR],
  ])('%s mostra a mensagem correta', async (_case, status, body, expected) => {
    vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) =>
      Promise.resolve(init?.method === 'POST'
        ? new Response(body, { status })
        : Response.json([])),
    ));
    render(<TodosPanel />);
    await screen.findByText('Nenhuma tarefa ainda');
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(expected);
    expect(screen.getByLabelText('Nova tarefa')).toHaveValue('Nova');
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });
});

describe('#21 — validação do contrato', () => {
  const invalid = [
    ['sem done', { id: 2, title: 'Inválida', createdAt: valid.createdAt, plannedDate: valid.plannedDate, priority: valid.priority }],
    ['done com tipo errado', { ...valid, id: 2, title: 'Inválida', done: 'false' }],
    ['sem createdAt', { id: 2, title: 'Inválida', done: false, plannedDate: valid.plannedDate, priority: valid.priority }],
    ['createdAt com tipo errado', { ...valid, id: 2, title: 'Inválida', createdAt: 123 }],
    ['data planejada inválida', { ...valid, id: 2, title: 'Inválida', plannedDate: '2026-02-30' }],
    ['importância inválida', { ...valid, id: 2, title: 'Inválida', priority: 'urgente' }],
  ] as const;

  it.each(invalid)('descarta no GET item %s e preserva o válido', async (_case, item) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([valid, item])));
    render(<TodosPanel />);
    expect(await screen.findByText('Nova', { selector: 'li' })).toBeInTheDocument();
    expect(screen.queryByText('Inválida')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it.each(invalid)('trata no POST item %s como falha', async (_case, item) => {
    vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) =>
      Promise.resolve(init?.method === 'POST'
        ? Response.json(item, { status: 201 })
        : Response.json([])),
    ));
    render(<TodosPanel />);
    await screen.findByText('Nenhuma tarefa ainda');
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(SUBMIT_ERROR);
    expect(screen.getByLabelText('Nova tarefa')).toHaveValue('Nova');
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });
});
