import { useCallback, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { plannedDateSchema, todoPrioritySchema, type CreateTodoInput, type Todo, type UpdateTodoInput } from '@lista-tarefas/contracts';
import { useTodoFilter, weekRange } from './filter-store';

export const TODOS_URL = '/api/todos';
export const LOAD_ERROR = 'Não foi possível carregar as tarefas.';
export const SUBMIT_ERROR = 'Não foi possível adicionar a tarefa. Tente novamente.';
export const UPDATE_ERROR = 'Não foi possível atualizar a tarefa. Tente novamente.';
export const DELETE_ERROR = 'Não foi possível excluir a tarefa. Tente novamente.';
export const RESTORE_ERROR = 'Não foi possível desfazer a exclusão. Tente novamente.';

export type TodosStatus = 'loading' | 'ready' | 'error';
type Session = { created: boolean; updated: Map<number, Todo>; unqueried: Map<number, Todo>; moved: Set<number>; deleted: Set<number> };
const sessions = new WeakMap<QueryClient, Map<string, Session>>();

function getSession(client: QueryClient, date: string): Session {
  let dates = sessions.get(client);
  if (!dates) {
    dates = new Map();
    sessions.set(client, dates);
  }
  let session = dates.get(date);
  if (!session) {
    session = { created: false, updated: new Map(), unqueried: new Map(), moved: new Set(), deleted: new Set() };
    dates.set(date, session);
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
    typeof value.createdAt === 'string' &&
    'plannedDate' in value &&
    plannedDateSchema.safeParse(value.plannedDate).success &&
    'priority' in value &&
    todoPrioritySchema.safeParse(value.priority).success &&
    (!('description' in value) || typeof value.description === 'string')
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
async function fetchTodosBody(signal: AbortSignal, from?: string, to?: string): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    let retryable = true;
    try {
      const url = from && to ? `${TODOS_URL}?from=${from}&to=${to}` : TODOS_URL;
      const response = await fetch(url, { signal, cache: 'no-store' });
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
async function readErrorMessage(response: Response, fallback = SUBMIT_ERROR): Promise<string> {
  if (response.status < 400 || response.status >= 500) return fallback;
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string') {
      const message = body.message.trim();
      if (message) return message;
    }
  } catch {
    // corpo ausente ou que não é JSON
  }
  return fallback;
}

class SubmitResponseError extends Error {}

async function postTodo(input: CreateTodoInput): Promise<Todo> {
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

/** 404 conta como sucesso: a tarefa já não existe. */
async function deleteTodoRequest(id: number): Promise<void> {
  const response = await fetch(`${TODOS_URL}/${id}`, { method: 'DELETE' });
  if (!response.ok && response.status !== 404) throw new SubmitResponseError(await readErrorMessage(response, DELETE_ERROR));
}

/** Erro 4xx do restore: a mensagem é do servidor e o aviso de desfazer deve ser encerrado. */
class RestoreRejectedError extends Error {}

async function restoreTodoRequest(id: number): Promise<Todo> {
  const response = await fetch(`${TODOS_URL}/${id}/restore`, { method: 'POST' });
  if (!response.ok) {
    const message = await readErrorMessage(response, RESTORE_ERROR);
    if (response.status >= 400 && response.status < 500) throw new RestoreRejectedError(message);
    throw new Error(RESTORE_ERROR);
  }
  const restored: unknown = await response.json();
  if (!isTodo(restored) || restored.id !== id) throw new Error(RESTORE_ERROR);
  return restored;
}

/** Chave de cache de uma sessão (`__all__`, um dia ou `início:fim`). */
function sessionQueryKey(name: string): readonly string[] {
  if (name === '__all__') return ['todos', 'all'];
  const [start, end = start] = name.split(':');
  return name.includes(':') ? ['todos', start, end] : ['todos', start];
}

/**
 * Devolve a tarefa restaurada aos caches cujo intervalo a contém (na ordem por id, onde ela estava)
 * e tira o id de `deleted` das sessões, para um GET em voo não a esconder.
 */
function applyRestore(client: QueryClient, restored: Todo) {
  // Sessões primeiro: o merge do cache consulta `deleted` ao publicar a lista nova.
  for (const [name, session] of sessions.get(client) ?? []) {
    session.deleted.delete(restored.id);
    const bounds = sessionBounds(name);
    if (name && (!bounds || (bounds[0] <= restored.plannedDate && restored.plannedDate <= bounds[1]))) {
      const state = client.getQueryState<Todo[]>(sessionQueryKey(name));
      if (state?.status !== 'success' && state?.status !== 'error') session.unqueried.set(restored.id, restored);
    }
  }
  for (const [key, data] of client.getQueriesData<Todo[]>({ queryKey: ['todos'] })) {
    if (!data || data.some((todo) => todo.id === restored.id)) continue;
    const bounds: [string, string] | null = key[1] === 'all' ? null : key.length === 2 ? [String(key[1]), String(key[1])] : [String(key[1]), String(key[2])];
    if (bounds && (!bounds[0] || restored.plannedDate < bounds[0] || restored.plannedDate > bounds[1])) continue;
    const at = data.findIndex((todo) => todo.id > restored.id);
    client.setQueryData<Todo[]>(key, at === -1 ? [...data, restored] : [...data.slice(0, at), restored, ...data.slice(at)]);
  }
}

async function patchTodo({ id, input }: { id: number; input: UpdateTodoInput }): Promise<Todo> {
  const response = await fetch(`${TODOS_URL}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new SubmitResponseError(await readErrorMessage(response, UPDATE_ERROR));
  const updated: unknown = await response.json();
  if (!isTodo(updated) || updated.id !== id || !matchesInput(updated, input)) throw new Error(UPDATE_ERROR);
  return updated;
}

/** A resposta precisa refletir cada campo enviado (título e descrição aparados; descrição vazia = ausente). */
function matchesInput(updated: Todo, input: UpdateTodoInput): boolean {
  if ('done' in input && updated.done !== input.done) return false;
  if ('title' in input && input.title !== undefined && updated.title !== input.title.trim()) return false;
  if ('plannedDate' in input && input.plannedDate !== undefined && updated.plannedDate !== input.plannedDate) return false;
  if ('priority' in input && input.priority !== undefined && updated.priority !== input.priority) return false;
  if ('description' in input && input.description !== undefined && (updated.description ?? '') !== input.description.trim()) return false;
  return true;
}

/** Intervalo de datas que uma sessão de cache cobre; `null` para a lista completa. */
function sessionBounds(key: string): [string, string] | null {
  if (key === '__all__' || !key) return null;
  const [start, end = start] = key.split(':');
  return [start, end];
}

/**
 * Reflete a tarefa atualizada em todos os caches e sessões de intervalo: a que mudou de data sai
 * dos intervalos que já não a contêm e entra nos que passam a contê-la.
 */
function applyToCaches(client: QueryClient, updated: Todo, moved: boolean) {
  const inside = (bounds: [string, string] | null) => !bounds || (bounds[0] <= updated.plannedDate && updated.plannedDate <= bounds[1]);
  // Sessões primeiro: o merge do cache consulta `moved` ao publicar a lista nova.
  if (moved) {
    for (const [name, session] of sessions.get(client) ?? []) {
      const bounds = sessionBounds(name);
      if (!bounds) continue;
      session.moved.add(updated.id);
      if (!inside(bounds)) {
        session.unqueried.delete(updated.id);
        continue;
      }
      const queryKey = bounds[0] === bounds[1] && !name.includes(':') ? ['todos', bounds[0]] : ['todos', bounds[0], bounds[1]];
      const state = client.getQueryState<Todo[]>(queryKey);
      session.updated.set(updated.id, updated);
      if (state?.status !== 'success' && state?.status !== 'error') session.unqueried.set(updated.id, updated);
    }
  }
  for (const [key, data] of client.getQueriesData<Todo[]>({ queryKey: ['todos'] })) {
    if (!data) continue;
    const bounds: [string, string] | null = key[1] === 'all' ? null : key.length === 2 ? [String(key[1]), String(key[1])] : [String(key[1]), String(key[2])];
    if (bounds && !bounds[0]) continue;
    const has = data.some((todo) => todo.id === updated.id);
    if (!moved) {
      if (has) client.setQueryData<Todo[]>(key, data.map((todo) => (todo.id === updated.id ? updated : todo)));
    } else if (has) {
      client.setQueryData<Todo[]>(key, inside(bounds) ? data.map((todo) => (todo.id === updated.id ? updated : todo)) : data.filter((todo) => todo.id !== updated.id));
    } else if (inside(bounds)) {
      client.setQueryData<Todo[]>(key, [...data, updated]);
    }
  }
}

type TodoRange = { start: string; end: string };

/** Tarefa editada para outra data deixa de valer no intervalo antigo, mesmo que um GET em voo ainda a traga. */
function stillInRange(bounds: [string, string] | null, session: Session) {
  return (todo: Todo) => !session.deleted.has(todo.id) && (!bounds || !session.moved.has(todo.id) || (bounds[0] <= todo.plannedDate && todo.plannedDate <= bounds[1]));
}

/** Mescla o que o GET trouxe com o que foi escrito enquanto ele estava em voo. */
function mergeWithSession(session: Session, bounds: [string, string] | null) {
  return (oldData: unknown, newData: unknown) => {
    const current = (oldData ?? []) as Todo[];
    const incoming = newData as Todo[];
    const known = new Set(incoming.map((todo) => todo.id));
    const retained = [...current, ...session.unqueried.values()].filter((todo) => {
      if (known.has(todo.id)) return false;
      known.add(todo.id);
      return true;
    });
    return [...incoming, ...retained].map((todo) => session.updated.get(todo.id) ?? todo).filter(stillInRange(bounds, session));
  };
}

/**
 * Tarefas da semana do dia aberto para a faixa de dias: mesma chave de cache da visão Semana,
 * sem relação com o estado da lista. `undefined` enquanto carrega ou se falhar.
 */
export function useWeekTodos(enabled: boolean): Todo[] | undefined {
  const client = useQueryClient();
  const { date } = useTodoFilter();
  const range = date ? weekRange(date) : undefined;
  const session = getSession(client, range ? `${range.start}:${range.end}` : '');
  const query = useQuery({
    queryKey: ['todos', range?.start ?? '', range?.end ?? ''],
    enabled: Boolean(enabled && range),
    queryFn: async ({ signal }) => {
      const body = await fetchTodosBody(signal, range?.start, range?.end);
      if (!Array.isArray(body)) throw new Error(LOAD_ERROR);
      return body.filter(isTodo);
    },
    structuralSharing: mergeWithSession(session, range ? [range.start, range.end] : null),
    retry: false,
    networkMode: 'always',
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retryOnMount: false,
  });
  return enabled && query.isSuccess ? query.data : undefined;
}

export function useTodos({ includeOverdue = false, range }: { includeOverdue?: boolean; range?: TodoRange } = {}) {
  const client = useQueryClient();
  const { date, today } = useTodoFilter();
  const isCurrentPeriod = Boolean(includeOverdue && date && today &&
    (range ? range.start <= today && today <= range.end : date === today));
  const todosKey = range ? ['todos', range.start, range.end] as const : ['todos', date] as const;
  const session = getSession(client, range ? `${range.start}:${range.end}` : date);
  const allSession = getSession(client, '__all__');
  const query = useQuery({
    queryKey: todosKey,
    enabled: Boolean(date),
    queryFn: async ({ signal }) => {
      const body = await fetchTodosBody(signal, range?.start ?? date, range?.end ?? date);
      if (!Array.isArray(body)) throw new Error(LOAD_ERROR);
      return body.filter(isTodo);
    },
    // Executa na publicação do cache, não na resolução do fetch: uma escrita
    // confirmada entre essas etapas também precisa entrar na reconciliação.
    structuralSharing: (oldData, newData) => {
      const current = (oldData ?? []) as Todo[];
      const incoming = newData as Todo[];
      const known = new Set(incoming.map((todo) => todo.id));
      const retained = [...current, ...session.unqueried.values()].filter((todo) => {
        if (known.has(todo.id)) return false;
        known.add(todo.id);
        return true;
      });
      return [...incoming.map((todo) => session.updated.get(todo.id) ?? todo), ...retained.map((todo) => session.updated.get(todo.id) ?? todo)]
        .filter(stillInRange(range ? [range.start, range.end] : [date, date], session));
    },
    retry: false,
    networkMode: 'always',
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retryOnMount: false,
  });
  const allQuery = useQuery({
    queryKey: ['todos', 'all'],
    enabled: isCurrentPeriod,
    queryFn: async ({ signal }) => {
      const body = await fetchTodosBody(signal);
      if (!Array.isArray(body)) throw new Error(LOAD_ERROR);
      return body.filter(isTodo);
    },
    structuralSharing: (oldData, newData) => {
      const current = (oldData ?? []) as Todo[];
      const incoming = newData as Todo[];
      const known = new Set(incoming.map((todo) => todo.id));
      const retained = [...current, ...allSession.unqueried.values()].filter((todo) => {
        if (known.has(todo.id)) return false;
        known.add(todo.id);
        return true;
      });
      return [...incoming.map((todo) => allSession.updated.get(todo.id) ?? todo), ...retained.map((todo) => allSession.updated.get(todo.id) ?? todo)]
        .filter((todo) => !allSession.deleted.has(todo.id));
    },
    retry: false,
    networkMode: 'always',
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retryOnMount: false,
  });
  const cached = query.data ?? [];
  const cachedIds = new Set(cached.map((todo) => todo.id));
  const todos = [...cached, ...[...session.unqueried.values()].filter((todo) => !cachedIds.has(todo.id))]
    .map((todo) => session.updated.get(todo.id) ?? todo);
  const selectedTodos = isCurrentPeriod
    ? [...todos, ...(allQuery.data ?? []).filter((todo) =>
      !todo.done && todo.plannedDate < today && !todos.some((selected) => selected.id === todo.id),
    )]
    : todos;
  const status: TodosStatus = query.fetchStatus === 'fetching' || query.isPending ||
    (isCurrentPeriod && (allQuery.fetchStatus === 'fetching' || allQuery.isPending))
    ? 'loading'
    : (query.isError && (!session.created || isCurrentPeriod)) || (isCurrentPeriod && allQuery.isError) ? 'error' : 'ready';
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
  const addTodo = useCallback(async (input: CreateTodoInput, beforeConfirm?: (created: Todo) => void): Promise<Todo | null> => {
    if (sendingRef.current) return null;
    sendingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      // Dispara a requisição antes da primeira pausa, como no fluxo original.
      const created = await post(postTodo(input));
      beforeConfirm?.(created);
      // O GET inicial pode ter trazido essa tarefa antes da resposta do POST: só acrescenta se o id ainda não está na lista.
      const targetDate = input.plannedDate;
      const isInCurrentRange = Boolean(range && range.start <= targetDate && targetDate <= range.end);
      const isInCurrentQuery = range ? isInCurrentRange : targetDate === date;
      const key = isInCurrentQuery ? todosKey : ['todos', targetDate];
      const targetSession = isInCurrentQuery
        ? session
        : getSession(client, targetDate);
      const targetState = client.getQueryState<Todo[]>(key);
      if (targetState && !(targetDate !== date && targetState.status === 'error')) {
        client.setQueryData<Todo[]>(key, (current = []) => (current.some((todo) => todo.id === created.id) ? current : [...current, created]));
      } else {
        // Não inicializa o cache de um dia não consultado nem encobre erro de outro dia.
        targetSession.unqueried.set(created.id, created);
      }
      if (!range && date) {
        // Faixa de dias: a semana do dia aberto, se já consultada ou em voo.
        const week = weekRange(date);
        if (week.start <= targetDate && targetDate <= week.end) {
          const weekKey = ['todos', week.start, week.end] as const;
          const weekState = client.getQueryState<Todo[]>(weekKey);
          if (weekState?.status === 'success') {
            client.setQueryData<Todo[]>(weekKey, (current = []) => (current.some((todo) => todo.id === created.id) ? current : [...current, created]));
          } else if (weekState?.status !== 'error') {
            getSession(client, `${week.start}:${week.end}`).unqueried.set(created.id, created);
          }
        }
      }
      const allState = client.getQueryState<Todo[]>(['todos', 'all']);
      if (allState?.status === 'success') {
        client.setQueryData<Todo[]>(['todos', 'all'], (current = []) =>
          current.some((todo) => todo.id === created.id) ? current : [...current, created],
        );
      } else if (allState?.status !== 'error') {
        allSession.unqueried.set(created.id, created);
      }
      // Um POST ok tira o erro de carga; se o GET ainda está em andamento, segue em `loading` e,
      // se ele falhar depois, a sessão impede que o erro de carga reapareça no dia aberto.
      if (isInCurrentQuery) targetSession.created = true;
      return created;
    } catch (failure) {
      // Só o erro de HTTP 4xx validado pela função de mutação contém mensagem específica.
      setError(failure instanceof SubmitResponseError ? failure.message : SUBMIT_ERROR);
      return null;
    } finally {
      sendingRef.current = false;
      setSubmitting(false);
    }
  }, [client, date, post, range?.start, range?.end, session]);

  /** Com `onError`, a falha vai para quem chamou (mensagem no painel) em vez do alerta global da lista. */
  const updateTodo = useCallback(async (id: number, input: UpdateTodoInput, beforeConfirm?: (updated: Todo) => void, onError?: (message: string) => void): Promise<boolean> => {
    if (updatingRef.current.has(id)) return false;
    updatingRef.current.add(id);
    setUpdatingIds(new Set(updatingRef.current));
    setUpdateError(null);
    try {
      const updated = await patch(patchTodo({ id, input }));
      beforeConfirm?.(updated);
      session.updated.set(id, updated);
      // A tarefa projetada pode pertencer a outro dia cujo GET ainda está em voo.
      // Registre o PATCH nessa sessão antes de publicar qualquer resposta antiga.
      const originSession = getSession(client, updated.plannedDate);
      originSession.updated.set(id, updated);
      if (originSession.unqueried.has(id)) originSession.unqueried.set(id, updated);
      allSession.updated.set(id, updated);
      if (!range && date) {
        const week = weekRange(date);
        getSession(client, `${week.start}:${week.end}`).updated.set(id, updated);
      }
      if (session.unqueried.has(id)) session.unqueried.set(id, updated);
      // Não transforme a falha do GET em sucesso ao salvar o PATCH.
      if (!query.isError || session.created) {
        client.setQueryData<Todo[]>(todosKey, (current = []) => current.map((todo) => (todo.id === id ? updated : todo)));
      }
      client.setQueryData<Todo[]>(['todos', 'all'], (current) =>
        current?.map((todo) => (todo.id === id ? updated : todo)),
      );
      applyToCaches(client, updated, 'plannedDate' in input && input.plannedDate !== undefined);
      return true;
    } catch (failure) {
      const message = failure instanceof SubmitResponseError ? failure.message : UPDATE_ERROR;
      if (onError) onError(message);
      else setUpdateError(message);
      return false;
    } finally {
      updatingRef.current.delete(id);
      setUpdatingIds(new Set(updatingRef.current));
    }
  }, [client, date, patch, query.isError, session, todosKey]);

  /** Com `onError`, a falha vai para quem chamou (mensagem na confirmação) em vez do alerta global da lista. */
  const removeTodo = useCallback(async (id: number, onError?: (message: string) => void): Promise<boolean> => {
    if (updatingRef.current.has(id)) return false;
    updatingRef.current.add(id);
    setUpdatingIds(new Set(updatingRef.current));
    setUpdateError(null);
    try {
      await deleteTodoRequest(id);
      // Sessões primeiro: o merge do cache consulta `deleted` ao publicar a lista nova.
      for (const other of sessions.get(client)?.values() ?? []) {
        other.deleted.add(id);
        other.updated.delete(id);
        other.unqueried.delete(id);
      }
      for (const [key, data] of client.getQueriesData<Todo[]>({ queryKey: ['todos'] })) {
        if (data?.some((todo) => todo.id === id)) client.setQueryData<Todo[]>(key, data.filter((todo) => todo.id !== id));
      }
      return true;
    } catch (failure) {
      const message = failure instanceof SubmitResponseError ? failure.message : DELETE_ERROR;
      if (onError) onError(message);
      else setUpdateError(message);
      return false;
    } finally {
      updatingRef.current.delete(id);
      setUpdatingIds(new Set(updatingRef.current));
    }
  }, [client]);

  /**
   * Desfaz a exclusão. `onError(mensagem, encerra)`: `encerra` é verdadeiro no 4xx (o servidor recusou:
   * não adianta tentar de novo). Devolve a tarefa restaurada ou `null`.
   */
  const restoreTodo = useCallback(async (id: number, onError?: (message: string, closes: boolean) => void): Promise<Todo | null> => {
    if (updatingRef.current.has(id)) return null;
    updatingRef.current.add(id);
    setUpdatingIds(new Set(updatingRef.current));
    try {
      const restored = await restoreTodoRequest(id);
      applyRestore(client, restored);
      return restored;
    } catch (failure) {
      if (failure instanceof RestoreRejectedError) onError?.(failure.message, true);
      else onError?.(RESTORE_ERROR, false);
      return null;
    } finally {
      updatingRef.current.delete(id);
      setUpdatingIds(new Set(updatingRef.current));
    }
  }, [client]);

  const overdueIds = new Set(
    isCurrentPeriod ? selectedTodos.filter((todo) => todo.plannedDate < today && !todo.done).map((todo) => todo.id) : [],
  );
  return { todos: selectedTodos, overdueIds, status, submitting, error, addTodo, updateTodo, removeTodo, restoreTodo, updatingIds, updateError };
}
