import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreateTodoInput, Todo } from '@lista-tarefas/contracts';

export const TODOS_URL = '/api/todos';
export const LOAD_ERROR = 'Não foi possível carregar as tarefas.';
export const SUBMIT_ERROR = 'Não foi possível adicionar a tarefa. Tente novamente.';

export type TodosStatus = 'loading' | 'ready' | 'error';

function isTodo(value: unknown): value is Todo {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    'title' in value &&
    typeof value.title === 'string'
  );
}

/** Usa o `message` do erro 4xx do contrato; sem ele, cai na mensagem genérica. */
async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string') {
      return body.message;
    }
  } catch {
    // corpo ausente ou que não é JSON
  }
  return SUBMIT_ERROR;
}

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [status, setStatus] = useState<TodosStatus>('loading');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Trava síncrona: o estado `submitting` só muda no re-render, tarde para um Enter/clique duplo.
  const sendingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(TODOS_URL, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error(LOAD_ERROR);
        const body: unknown = await response.json();
        if (!Array.isArray(body)) throw new Error(LOAD_ERROR);
        const fromServer = body.filter(isTodo);
        // Mescla pelo id: servidor primeiro, depois as criadas na sessão que ele ainda não conhece.
        setTodos((current) => {
          const known = new Set(fromServer.map((todo) => todo.id));
          return [...fromServer, ...current.filter((todo) => !known.has(todo.id))];
        });
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  /** Devolve `true` quando a tarefa foi criada; em falha, `error` traz a mensagem. */
  const addTodo = useCallback(async (title: string): Promise<boolean> => {
    if (sendingRef.current) return false;
    sendingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const input: CreateTodoInput = { title };
      const response = await fetch(TODOS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!response.ok) {
        setError(await readErrorMessage(response));
        return false;
      }
      const created: unknown = await response.json();
      if (!isTodo(created)) throw new Error(SUBMIT_ERROR);
      // O GET inicial pode ter trazido essa tarefa antes da resposta do POST: só acrescenta se o id ainda não está na lista.
      setTodos((current) => (current.some((todo) => todo.id === created.id) ? current : [...current, created]));
      return true;
    } catch {
      setError(SUBMIT_ERROR);
      return false;
    } finally {
      sendingRef.current = false;
      setSubmitting(false);
    }
  }, []);

  return { todos, status, submitting, error, addTodo };
}
