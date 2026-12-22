import { plannedDateSchema, todoPrioritySchema, type ClearCompletedInput, type CreateTodoInput, type Todo, type UpdateTodoInput } from '@lista-tarefas/contracts';
import { apiFetch } from '@/lib/api-fetch';

export const TODOS_URL = '/api/todos';
export const LOAD_ERROR = 'Não foi possível carregar as tarefas.';
export const SUBMIT_ERROR = 'Não foi possível adicionar a tarefa. Tente novamente.';
export const UPDATE_ERROR = 'Não foi possível atualizar a tarefa. Tente novamente.';
export const DELETE_ERROR = 'Não foi possível excluir a tarefa. Tente novamente.';
export const CLEAR_ERROR = 'Não foi possível limpar as tarefas concluídas. Tente novamente.';
export const RESTORE_ERROR = 'Não foi possível desfazer a exclusão. Tente novamente.';

export function isTodo(value: unknown): value is Todo {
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
export async function fetchTodosBody(signal: AbortSignal, from?: string, to?: string): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    let retryable = true;
    try {
      const url = from && to ? `${TODOS_URL}?from=${from}&to=${to}` : TODOS_URL;
      const response = await apiFetch(url, { signal, cache: 'no-store' });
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

/** Corpo do GET já validado: lista de tarefas, ou erro de carga. */
export async function fetchTodos(signal: AbortSignal, from?: string, to?: string): Promise<Todo[]> {
  const body = await fetchTodosBody(signal, from, to);
  if (!Array.isArray(body)) throw new Error(LOAD_ERROR);
  return body.filter(isTodo);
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

export class SubmitResponseError extends Error {}

export async function postTodo(input: CreateTodoInput): Promise<Todo> {
  const response = await apiFetch(TODOS_URL, {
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
export async function deleteTodoRequest(id: number): Promise<void> {
  const response = await apiFetch(`${TODOS_URL}/${id}`, { method: 'DELETE' });
  if (!response.ok && response.status !== 404) throw new SubmitResponseError(await readErrorMessage(response, DELETE_ERROR));
}

/** Devolve as tarefas que o servidor apagou de fato (ele ignora o que já não está concluído ou não é da conta). */
export async function clearCompletedRequest(ids: number[]): Promise<Todo[]> {
  const input: ClearCompletedInput = { ids };
  const response = await apiFetch(`${TODOS_URL}/clear-completed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new SubmitResponseError(await readErrorMessage(response, CLEAR_ERROR));
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !('removed' in body) || !Array.isArray(body.removed) || !body.removed.every(isTodo)) {
    throw new Error(CLEAR_ERROR);
  }
  return body.removed;
}

/** Erro 4xx do restore: a mensagem é do servidor e o aviso de desfazer deve ser encerrado. */
export class RestoreRejectedError extends Error {}

export async function restoreTodoRequest(id: number): Promise<Todo> {
  const response = await apiFetch(`${TODOS_URL}/${id}/restore`, { method: 'POST' });
  if (!response.ok) {
    const message = await readErrorMessage(response, RESTORE_ERROR);
    if (response.status >= 400 && response.status < 500) throw new RestoreRejectedError(message);
    throw new Error(RESTORE_ERROR);
  }
  const restored: unknown = await response.json();
  if (!isTodo(restored) || restored.id !== id) throw new Error(RESTORE_ERROR);
  return restored;
}

export async function patchTodo({ id, input }: { id: number; input: UpdateTodoInput }): Promise<Todo> {
  const response = await apiFetch(`${TODOS_URL}/${id}`, {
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
