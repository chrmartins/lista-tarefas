import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import type { KanbanBoard } from '@lista-tarefas/contracts';
import { CREATE_LANE_ERROR, fetchBoard, postLane, ProjectNotFoundError, RejectedError } from './kanban-api';
import { boardKey, refreshProjects } from './query-keys';

export type CreateLaneResult = { ok: true } | { ok: false; message: string };

/** O quadro (uma consulta só) e a criação otimista de raia, com a raia temporária desfeita se o servidor recusar. */
export function useBoard(boardId: number) {
  const client = useQueryClient();
  const key = boardKey(boardId);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetchBoard(boardId, signal),
    staleTime: Infinity,
  });
  const sending = useRef(false);
  const tempId = useRef(0);

  async function createLane(name: string): Promise<CreateLaneResult> {
    if (sending.current) return { ok: true };
    sending.current = true;
    const id = --tempId.current;
    try {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<KanbanBoard>(key, (board) => board && { lanes: [...board.lanes, { id, name, cards: [] }] });
      const created = await postLane(boardId, name);
      client.setQueryData<KanbanBoard>(key, (board) => board && {
        lanes: board.lanes.map((lane) => (lane.id === id ? { ...lane, id: created.id, name: created.name } : lane)),
      });
      refreshProjects(client);
      return { ok: true };
    } catch (error) {
      client.setQueryData<KanbanBoard>(key, (board) => board && { lanes: board.lanes.filter((lane) => lane.id !== id) });
      return { ok: false, message: error instanceof RejectedError ? error.message : CREATE_LANE_ERROR };
    } finally {
      sending.current = false;
    }
  }

  return {
    board: query.data,
    status: query.error instanceof ProjectNotFoundError ? 'not-found' as const : query.isError ? 'error' as const : query.isSuccess ? 'ready' as const : 'loading' as const,
    reload: () => void query.refetch(),
    createLane,
  };
}
