import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import type { KanbanBoard } from '@lista-tarefas/contracts';
import { CREATE_LANE_ERROR, fetchBoard, postLane, RejectedError } from './kanban-api';

export const BOARD_KEY = ['kanban', 'board'] as const;

export type CreateLaneResult = { ok: true } | { ok: false; message: string };

/** O quadro (uma consulta só) e a criação otimista de raia, com a raia temporária desfeita se o servidor recusar. */
export function useBoard() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: BOARD_KEY,
    queryFn: ({ signal }) => fetchBoard(signal),
    staleTime: Infinity,
  });
  const sending = useRef(false);
  const tempId = useRef(0);

  async function createLane(name: string): Promise<CreateLaneResult> {
    if (sending.current) return { ok: true };
    sending.current = true;
    const id = --tempId.current;
    try {
      await client.cancelQueries({ queryKey: BOARD_KEY });
      client.setQueryData<KanbanBoard>(BOARD_KEY, (board) => board && { lanes: [...board.lanes, { id, name, cards: [] }] });
      const created = await postLane(name);
      client.setQueryData<KanbanBoard>(BOARD_KEY, (board) => board && {
        lanes: board.lanes.map((lane) => (lane.id === id ? { ...lane, id: created.id, name: created.name } : lane)),
      });
      return { ok: true };
    } catch (error) {
      client.setQueryData<KanbanBoard>(BOARD_KEY, (board) => board && { lanes: board.lanes.filter((lane) => lane.id !== id) });
      return { ok: false, message: error instanceof RejectedError ? error.message : CREATE_LANE_ERROR };
    } finally {
      sending.current = false;
    }
  }

  return {
    board: query.data,
    status: query.isError ? 'error' as const : query.isSuccess ? 'ready' as const : 'loading' as const,
    reload: () => void query.refetch(),
    createLane,
  };
}
