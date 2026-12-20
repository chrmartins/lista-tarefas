import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { todoSearchResponseSchema, type Todo, type TodoPriority } from '@lista-tarefas/contracts';
import type { TodoFilter } from '../estado/filter-store';
import { apiFetch } from '@/lib/api-fetch';

export const SEARCH_URL = '/api/todos/search';
export const SEARCH_ERROR = 'Não foi possível buscar as tarefas. Tente novamente.';
/** Espera depois da última tecla; trocar um filtro e o Enter não esperam. */
export const SEARCH_DEBOUNCE_MS = 300;

export type TodoSearchStatus = 'idle' | 'pending' | 'ready' | 'error';

const STATUS_PARAM: Record<TodoFilter, 'pendentes' | 'concluidas' | undefined> = {
  Todas: undefined,
  Pendentes: 'pendentes',
  Concluídas: 'concluidas',
};

async function fetchSearch(texto: string, status: 'pendentes' | 'concluidas' | undefined, priority: TodoPriority | undefined, signal: AbortSignal) {
  const params = new URLSearchParams({ q: texto });
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  let body: unknown;
  try {
    const response = await apiFetch(`${SEARCH_URL}?${params}`, { signal, cache: 'no-store' });
    if (!response.ok) throw new Error(SEARCH_ERROR);
    body = await response.json();
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error(SEARCH_ERROR);
  }
  const parsed = todoSearchResponseSchema.safeParse(body);
  if (!parsed.success) throw new Error(SEARCH_ERROR);
  return parsed.data as { items: Todo[]; total: number };
}

/**
 * Busca no servidor. A chave (`todos-search`, fora do prefixo `todos` dos caches da agenda) leva o texto
 * e os filtros; o texto espera 300 ms depois da última tecla, os filtros e o Enter disparam na hora.
 */
export function useTodoSearch({ texto, status: filter, priority: priorityFilter }: { texto: string; status: TodoFilter; priority: TodoPriority | 'Todas' }) {
  const trimmed = texto.trim();
  const [sent, setSent] = useState('');
  const status = STATUS_PARAM[filter];
  const priority = priorityFilter === 'Todas' ? undefined : priorityFilter;

  useEffect(() => {
    if (trimmed === sent) return;
    if (trimmed === '') {
      setSent('');
      return;
    }
    const timer = setTimeout(() => setSent(trimmed), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [trimmed, sent]);

  const waiting = trimmed !== '' && sent !== trimmed;
  const enabled = trimmed !== '' && !waiting;
  const query = useQuery({
    queryKey: ['todos-search', sent, status ?? null, priority ?? null],
    queryFn: ({ signal }) => fetchSearch(sent, status, priority, signal),
    enabled,
    retry: false,
    gcTime: 0,
  });
  const { refetch } = query;
  const failed = enabled && query.isError;

  const search = useCallback(() => {
    if (trimmed === '') return;
    if (sent === trimmed && failed) void refetch();
    else setSent(trimmed);
  }, [trimmed, sent, failed, refetch]);

  let resultStatus: TodoSearchStatus = 'idle';
  if (trimmed !== '') {
    if (waiting) resultStatus = 'pending';
    else if (query.isError) resultStatus = 'error';
    else if (query.data && !query.isFetching) resultStatus = 'ready';
    else resultStatus = 'pending';
  }
  const ready = resultStatus === 'ready' ? query.data : undefined;
  return { status: resultStatus, items: ready?.items ?? [], total: ready?.total ?? 0, search };
}
