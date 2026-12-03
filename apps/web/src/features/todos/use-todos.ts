import { useCallback, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { CreateTodoInput, Todo, UpdateTodoInput } from '@lista-tarefas/contracts';

export const TODOS_URL = '/api/todos';
export const LOAD_ERROR = 'Não foi possível carregar as tarefas.';
export const SUBMIT_ERROR = 'Não foi possível adicionar a tarefa. Tente novamente.';
export const UPDATE_ERROR = 'Não foi possível atualizar a tarefa. Tente novamente.';

export type TodosStatus = 'loading' | 'ready' | 'error';
const TODOS_KEY = ['todos'] as const;
type Session = { created: boolean; updated: Map<number, Todo> };
const sessions = new WeakMap<QueryClient, Session>();

function getSession(client: QueryClient): Session {
  let session = sessions.get(client);
  if (!session) {
    session = { created: false, updated: new Map() };
    sessions.set(client, session);
  }
  return session;
}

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

class SubmitResponseError extends Error {}

async function postTodo(title: string): Promise<Todo> {
  const input: CreateTodoInput = { title };
  const response = await fetch(TODOS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new SubmitResponseError(await readErrorMessage(response));
  const created: unknown = await response.json();
  if (!isTodo(created)) throw new Error(SUBMIT_ERROR);
  return created;
}

async function patchTodo({ id, done }: { id: number; done: boolean }): Promise<Todo> {
  const input: UpdateTodoInput = { done };
  const response = await fetch(`${TODOS_URL}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(UPDATE_ERROR);
  const updated: unknown = await response.json();
  if (!isTodo(updated) || updated.id !== id || updated.done !== done) throw new Error(UPDATE_ERROR);
  return updated;
}

export function useTodos() {
  const client = useQueryClient();
  const session = getSession(client);
  const query = useQuery({
    queryKey: TODOS_KEY,
    queryFn: async ({ signal }) => {
      const body = await fetchTodosBody(signal);
      if (!Array.isArray(body)) throw new Error(LOAD_ERROR);
      return body.filter(isTodo);
    },
    // Executa na publicação do cache, não na resolução do fetch: uma escrita
    // confirmada entre essas etapas também precisa entrar na reconciliação.
    structuralSharing: (oldData, newData) => {
      const current = (oldData ?? []) as Todo[];
      const incoming = newData as Todo[];
      const known = new Set(incoming.map((todo) => todo.id));
      return [...incoming.map((todo) => session.updated.get(todo.id) ?? todo), ...current.filter((todo) => !known.has(todo.id))];
    },
    retry: false,
    networkMode: 'always',
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retryOnMount: false,
  });
  const todos = query.data ?? [];
  const status: TodosStatus = query.fetchStatus === 'fetching' || query.isPending
    ? 'loading'
    : query.isError && !session.created ? 'error' : 'ready';
  const { mutateAsync: post } = useMutation({ mutationFn: (request: Promise<Todo>) => request, retry: false, networkMode: 'always' });
  const { mutateAsync: patch } = useMutation({ mutationFn: (request: Promise<Todo>) => request, retry: false, networkMode: 'always' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updatingIds, setUpdatingIds] = useState<Set<number>>(() => new Set());
  const updatingRef = useRef(new Set<number>());
  // Trava síncrona: o estado `submitting` só muda no re-render, tarde para um Enter/clique duplo.
  const sendingRef = useRef(false);

  /** Devolve a tarefa criada; em falha, `error` traz a mensagem. */
  const addTodo = useCallback(async (title: string, beforeConfirm?: (created: Todo) => void): Promise<Todo | null> => {
    if (sendingRef.current) return null;
    sendingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      // Dispara a requisição antes da primeira pausa, como no fluxo original.
      const created = await post(postTodo(title));
      beforeConfirm?.(created);
      // O GET inicial pode ter trazido essa tarefa antes da resposta do POST: só acrescenta se o id ainda não está na lista.
      client.setQueryData<Todo[]>(TODOS_KEY, (current = []) => (current.some((todo) => todo.id === created.id) ? current : [...current, created]));
      // Um POST ok tira o erro de carga; se o GET ainda está em andamento, segue em `loading` e,
      // se ele falhar depois, a sessão impede que o erro de carga reapareça.
      session.created = true;
      return created;
    } catch (failure) {
      // Só o erro de HTTP 4xx validado pela função de mutação contém mensagem específica.
      setError(failure instanceof SubmitResponseError ? failure.message : SUBMIT_ERROR);
      return null;
    } finally {
      sendingRef.current = false;
      setSubmitting(false);
    }
  }, [client, post, session]);

  const updateTodo = useCallback(async (id: number, done: boolean, beforeConfirm?: (updated: Todo) => void): Promise<boolean> => {
    if (updatingRef.current.has(id)) return false;
    updatingRef.current.add(id);
    setUpdatingIds(new Set(updatingRef.current));
    setUpdateError(null);
    try {
      const updated = await patch(patchTodo({ id, done }));
      beforeConfirm?.(updated);
      session.updated.set(id, updated);
      client.setQueryData<Todo[]>(TODOS_KEY, (current = []) => current.map((todo) => (todo.id === id ? updated : todo)));
      return true;
    } catch {
      setUpdateError(UPDATE_ERROR);
      return false;
    } finally {
      updatingRef.current.delete(id);
      setUpdatingIds(new Set(updatingRef.current));
    }
  }, [client, patch, session]);

  return { todos, status, submitting, error, addTodo, updateTodo, updatingIds, updateError };
}
