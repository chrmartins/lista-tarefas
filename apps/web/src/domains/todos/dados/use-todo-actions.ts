import { useCallback, useRef, useState } from 'react';
import { useMutation, type QueryClient } from '@tanstack/react-query';
import type { CreateTodoInput, Todo, UpdateTodoInput } from '@lista-tarefas/contracts';
import { weekRange } from '@/lib/dates';
import {
  CLEAR_ERROR, DELETE_ERROR, RESTORE_ERROR, RestoreRejectedError, SUBMIT_ERROR, SubmitResponseError, UPDATE_ERROR,
  clearCompletedRequest, deleteTodoRequest, patchTodo, postTodo, restoreTodoRequest,
} from './todos-api';
import { CONTAGEM_KEY } from './use-contagem-de-hoje';
import { applyDelete, applyDeleteMany, applyRestore, applyToCaches, getSession, type Session, type TodoRange } from './todos-cache';

type Scope = {
  client: QueryClient;
  date: string;
  range?: TodoRange;
  session: Session;
  allSession: Session;
  todosKey: readonly string[];
  /** O GET do período aberto falhou (o PATCH não pode transformar a falha em sucesso). */
  loadFailed: boolean;
};

/** Escritas (criar, editar, excluir, restaurar) e o estado delas; o cache fica em `todos-cache.ts`. */
export function useTodoActions({ client, date, range, session, allSession, todosKey, loadFailed }: Scope) {
  const { mutateAsync: post } = useMutation({ mutationFn: (request: Promise<Todo>) => request, retry: false, networkMode: 'always' });
  const { mutateAsync: patch } = useMutation({ mutationFn: (request: Promise<Todo>) => request, retry: false, networkMode: 'always' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updatingIds, setUpdatingIds] = useState<Set<number>>(() => new Set());
  const updatingRef = useRef(new Set<number>());
  // Trava síncrona: o estado `submitting` só muda no re-render, tarde para um Enter/clique duplo.
  const sendingRef = useRef(false);
  const clearingRef = useRef(false);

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
      void client.invalidateQueries({ queryKey: CONTAGEM_KEY });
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
      if (!loadFailed || session.created) {
        client.setQueryData<Todo[]>(todosKey, (current = []) => current.map((todo) => (todo.id === id ? updated : todo)));
      }
      client.setQueryData<Todo[]>(['todos', 'all'], (current) =>
        current?.map((todo) => (todo.id === id ? updated : todo)),
      );
      applyToCaches(client, updated, 'plannedDate' in input && input.plannedDate !== undefined);
      void client.invalidateQueries({ queryKey: CONTAGEM_KEY });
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
  }, [client, date, patch, loadFailed, session, todosKey]);

  /** Com `onError`, a falha vai para quem chamou (mensagem na confirmação) em vez do alerta global da lista. */
  const removeTodo = useCallback(async (id: number, onError?: (message: string) => void): Promise<boolean> => {
    if (updatingRef.current.has(id)) return false;
    updatingRef.current.add(id);
    setUpdatingIds(new Set(updatingRef.current));
    setUpdateError(null);
    try {
      await deleteTodoRequest(id);
      applyDelete(client, id);
      void client.invalidateQueries({ queryKey: CONTAGEM_KEY });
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

  /** Apaga de uma vez as concluídas dos `ids`; devolve as que o servidor apagou ou `null` (a falha vai para `onError`). */
  const clearCompleted = useCallback(async (ids: number[], onError: (message: string) => void): Promise<Todo[] | null> => {
    if (clearingRef.current) return null;
    clearingRef.current = true;
    try {
      const removed = await clearCompletedRequest(ids);
      applyDeleteMany(client, removed.map((todo) => todo.id));
      void client.invalidateQueries({ queryKey: CONTAGEM_KEY });
      return removed;
    } catch (failure) {
      onError(failure instanceof SubmitResponseError ? failure.message : CLEAR_ERROR);
      return null;
    } finally {
      clearingRef.current = false;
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
      void client.invalidateQueries({ queryKey: CONTAGEM_KEY });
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

  return { submitting, error, updateError, updatingIds, addTodo, updateTodo, removeTodo, restoreTodo, clearCompleted };
}
