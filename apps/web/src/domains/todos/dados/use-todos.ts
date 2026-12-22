import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Todo } from '@lista-tarefas/contracts';
import { useTodoFilter } from '../estado/filter-store';
import { weekRange } from '@/lib/dates';
import { fetchTodos } from './todos-api';
import { getSession, mergeWithSession, stillInRange, type TodoRange } from './todos-cache';
import { useTodoActions } from './use-todo-actions';

// Os testes e o painel importam daqui: o que mudou de arquivo continua acessível pelo mesmo caminho.
export { DELETE_ERROR, LOAD_ERROR, RESTORE_ERROR, SUBMIT_ERROR, TODOS_URL, UPDATE_ERROR } from './todos-api';

export type TodosStatus = 'loading' | 'ready' | 'error';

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
    queryFn: ({ signal }) => fetchTodos(signal, range?.start, range?.end),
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
    queryFn: ({ signal }) => fetchTodos(signal, range?.start ?? date, range?.end ?? date),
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
    queryFn: ({ signal }) => fetchTodos(signal),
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
  const actions = useTodoActions({ client, date, range, session, allSession, todosKey, loadFailed: query.isError });

  const overdueIds = new Set(
    isCurrentPeriod ? selectedTodos.filter((todo) => todo.plannedDate < today && !todo.done).map((todo) => todo.id) : [],
  );
  const { submitting, error, addTodo, updateTodo, removeTodo, restoreTodo, clearCompleted, updatingIds, updateError } = actions;
  return { todos: selectedTodos, overdueIds, status, submitting, error, addTodo, updateTodo, removeTodo, restoreTodo, clearCompleted, updatingIds, updateError };
}
