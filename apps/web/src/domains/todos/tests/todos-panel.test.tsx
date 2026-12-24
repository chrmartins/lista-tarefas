import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { render, withoutWeekStrip } from '@/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { TodosPanel } from '../todos-panel';
import { localDate } from '@/lib/dates';

const VALIDATION = {
  statusCode: 400,
  message: 'title é obrigatório e deve ter de 1 a 200 caracteres',
  error: 'Bad Request',
};

const todo = (id: number, title: string): Todo => ({ id, title, done: false, createdAt: '2026-01-01T00:00:00.000Z', plannedDate: '2026-01-01', priority: 'media' });

/** Responde GET com `list` e POST com `post()`; devolve o mock para inspeção. */
function mockApi(list: Todo[] | Error, post: () => Promise<Response> = () => Promise.reject(new Error('sem POST'))) {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
    init?.method === 'POST'
      ? post()
      : list instanceof Error
        ? Promise.reject(list)
        : Promise.resolve(Response.json(list)),
  );
  vi.stubGlobal('fetch', withoutWeekStrip(fetchMock));
  return fetchMock;
}

function submit(text: string) {
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('TodosPanel', () => {
  it('estado vazio: mostra "Nenhuma tarefa ainda" e nenhuma lista', async () => {
    mockApi([]);
    render(<TodosPanel />);
    expect(await screen.findByText('Nenhuma tarefa ainda')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('lista as tarefas devolvidas pela api', async () => {
    mockApi([todo(1, 'A'), todo(2, 'B')]);
    render(<TodosPanel />);
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
  });

  it('erro ao carregar: avisa com role="alert"', async () => {
    vi.useFakeTimers();
    mockApi(new TypeError('fetch failed'));
    render(<TodosPanel />);
    // O GET tenta 3 vezes (esperas de 1 s e 2 s) antes de mostrar o erro.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as tarefas.');
  });

  it('sucesso: envia o title no POST, adiciona na lista e limpa o campo', async () => {
    const fetchMock = mockApi([], () => Promise.resolve(Response.json(todo(1, 'Comprar pão'), { status: 201 })));
    render(<TodosPanel />);
    await screen.findByText('Nenhuma tarefa ainda');

    submit('Comprar pão');

    expect(await screen.findByRole('listitem')).toHaveTextContent('Comprar pão');
    await waitFor(() => expect(screen.getByLabelText('Nova tarefa')).toHaveValue(''));
    expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/todos',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ title: 'Comprar pão', plannedDate: localDate(), priority: 'media' }) }),
    );
  });

  it('erro 400: mostra a message da api em role="alert", mantém a lista e o texto digitado', async () => {
    mockApi([todo(1, 'A')], () => Promise.resolve(Response.json(VALIDATION, { status: 400 })));
    render(<TodosPanel />);
    await screen.findByText('A');

    submit('   ');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(VALIDATION.message);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    const input = screen.getByLabelText('Nova tarefa');
    expect(input).toHaveValue('   ');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(VALIDATION.message);
  });

  it('CA-3: espaços preservam a lista e o campo sem enviar POST nem criar tarefa', async () => {
    const fetchMock = mockApi([todo(1, 'Primeira'), { ...todo(2, 'Segunda'), done: true }]);
    render(<TodosPanel />);
    await screen.findByRole('checkbox', { name: 'Segunda' });
    const itemsBefore = screen.getAllByRole('listitem').map((item) => item.querySelector('[role="checkbox"]')?.getAttribute('aria-label'));
    expect(itemsBefore).toEqual(['Primeira', 'Segunda']);
    expect(screen.getByRole('checkbox', { name: 'Primeira' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Segunda' })).toBeChecked();

    submit('   ');

    expect(await screen.findByRole('alert')).toHaveTextContent(VALIDATION.message);
    const input = screen.getByLabelText('Nova tarefa');
    expect(input).toHaveValue('   ');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(VALIDATION.message);
    expect(screen.getAllByRole('listitem').map((item) => item.querySelector('[role="checkbox"]')?.getAttribute('aria-label'))).toEqual(itemsBefore);
    expect(screen.getByRole('checkbox', { name: 'Primeira' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Segunda' })).toBeChecked();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls.every(([, init]) => init?.method !== 'POST')).toBe(true);
  });

  it('falha de rede no POST: mostra mensagem genérica e reabilita o botão', async () => {
    mockApi([], () => Promise.reject(new TypeError('fetch failed')));
    render(<TodosPanel />);
    await screen.findByText('Nenhuma tarefa ainda');

    submit('X');

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível adicionar a tarefa');
    expect(screen.getByRole('button', { name: 'Adicionar' })).toBeEnabled();
  });

  it('enviando: o botão fica desabilitado até a resposta chegar', async () => {
    let respond!: (response: Response) => void;
    mockApi([], () => new Promise<Response>((resolve) => (respond = resolve)));
    render(<TodosPanel />);
    await screen.findByText('Nenhuma tarefa ainda');
    const button = screen.getByRole('button', { name: 'Adicionar' });

    submit('Estudar');
    await waitFor(() => expect(button).toBeDisabled());

    respond(Response.json(todo(1, 'Estudar'), { status: 201 }));
    await waitFor(() => expect(button).toBeEnabled());
    expect(screen.getByRole('listitem')).toHaveTextContent('Estudar');
  });
});
