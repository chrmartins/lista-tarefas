import { useCallback, useEffect, useState } from 'react';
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

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(TODOS_URL, { signal: controller.signal, cache: 'no-store' });
        const body: unknown = await response.json();
        if (!response.ok || !Array.isArray(body)) throw new Error(LOAD_ERROR);
        setTodos(body.filter(isTodo));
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
      setTodos((current) => [...current, created]);
      return true;
    } catch {
      setError(SUBMIT_ERROR);
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  return { todos, status, submitting, error, addTodo };
}
