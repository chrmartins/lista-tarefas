import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreateTodoInput, Todo, UpdateTodoInput } from '@lista-tarefas/contracts';

export const TODOS_URL = '/api/todos';
export const LOAD_ERROR = 'Não foi possível carregar as tarefas.';
export const SUBMIT_ERROR = 'Não foi possível adicionar a tarefa. Tente novamente.';
export const UPDATE_ERROR = 'Não foi possível atualizar a tarefa. Tente novamente.';

export type TodosStatus = 'loading' | 'ready' | 'error';

function isTodo(value: unknown): value is Todo {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'done' in value &&
    typeof value.done === 'boolean' &&
    'createdAt' in value &&
    typeof value.createdAt === 'string'
  );
}

/** Esperas antes da 2ª e da 3ª tentativa do GET inicial (3 no total). */
const RETRY_DELAYS_MS = [1000, 2000];

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error('aborted'));
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(new Error('aborted'));
    }
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** GET com novas tentativas só para erro de rede ou 5xx; 4xx e corpo inválido falham de uma vez. */
async function fetchTodosBody(signal: AbortSignal): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    let retryable = true;
    try {
      const response = await fetch(TODOS_URL, { signal, cache: 'no-store' });
      retryable = response.status >= 500;
      if (!response.ok) throw new Error(LOAD_ERROR);
      retryable = false;
      return await response.json();
    } catch (error) {
      if (signal.aborted || !retryable || attempt >= RETRY_DELAYS_MS.length) throw error;
    }
    await wait(RETRY_DELAYS_MS[attempt], signal);
  }
}

/** Usa o `message` só em erro 4xx com texto (após `trim`); no resto, a mensagem genérica. */
async function readErrorMessage(response: Response): Promise<string> {
  if (response.status < 400 || response.status >= 500) return SUBMIT_ERROR;
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string') {
      const message = body.message.trim();
      if (message) return message;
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
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updatingIds, setUpdatingIds] = useState<Set<number>>(() => new Set());
  const updatingRef = useRef(new Set<number>());
  // Um GET iniciado antes do PATCH pode trazer uma versão antiga da tarefa.
  const updatedRef = useRef(new Map<number, Todo>());
  // Trava síncrona: o estado `submitting` só muda no re-render, tarde para um Enter/clique duplo.
  const sendingRef = useRef(false);
  // Já houve um POST bem-sucedido: o GET que falhar depois disso não pode trazer o erro de carga de volta.
  const createdRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const body = await fetchTodosBody(controller.signal);
        if (!Array.isArray(body)) throw new Error(LOAD_ERROR);
        const fromServer = body.filter(isTodo);
        // Mescla pelo id: servidor primeiro, depois as criadas na sessão que ele ainda não conhece.
        setTodos((current) => {
          const known = new Set(fromServer.map((todo) => todo.id));
          return [...fromServer.map((todo) => updatedRef.current.get(todo.id) ?? todo), ...current.filter((todo) => !known.has(todo.id))];
        });
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus(createdRef.current ? 'ready' : 'error');
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  /** Devolve a tarefa criada; em falha, `error` traz a mensagem. */
  const addTodo = useCallback(async (title: string, beforeConfirm?: (created: Todo) => void): Promise<Todo | null> => {
    if (sendingRef.current) return null;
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
        return null;
      }
      const created: unknown = await response.json();
      if (!isTodo(created)) throw new Error(SUBMIT_ERROR);
      beforeConfirm?.(created);
      // O GET inicial pode ter trazido essa tarefa antes da resposta do POST: só acrescenta se o id ainda não está na lista.
      setTodos((current) => (current.some((todo) => todo.id === created.id) ? current : [...current, created]));
      // Um POST ok tira o erro de carga; se o GET ainda está em andamento, segue em `loading` e,
      // se ele falhar depois, o catch do GET usa `createdRef` para não mostrar o erro.
      createdRef.current = true;
      setStatus((current) => (current === 'error' ? 'ready' : current));
      return created;
    } catch {
      setError(SUBMIT_ERROR);
      return null;
    } finally {
      sendingRef.current = false;
      setSubmitting(false);
    }
  }, []);

  const updateTodo = useCallback(async (id: number, done: boolean, beforeConfirm?: (updated: Todo) => void): Promise<boolean> => {
    if (updatingRef.current.has(id)) return false;
    updatingRef.current.add(id);
    setUpdatingIds(new Set(updatingRef.current));
    setUpdateError(null);
    try {
      const input: UpdateTodoInput = { done };
      const response = await fetch(`${TODOS_URL}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error(UPDATE_ERROR);
      const updated: unknown = await response.json();
      if (!isTodo(updated) || updated.id !== id || updated.done !== done) throw new Error(UPDATE_ERROR);
      beforeConfirm?.(updated);
      updatedRef.current.set(id, updated);
      setTodos((current) => current.map((todo) => (todo.id === id ? updated : todo)));
      return true;
    } catch {
      setUpdateError(UPDATE_ERROR);
      return false;
    } finally {
      updatingRef.current.delete(id);
      setUpdatingIds(new Set(updatingRef.current));
    }
  }, []);

  return { todos, status, submitting, error, addTodo, updateTodo, updatingIds, updateError };
}
