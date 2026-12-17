import { useQueryClient } from '@tanstack/react-query';
import type { KanbanBoard } from '@lista-tarefas/contracts';
import { locateCard, moveInLanes } from './board-order';
import { postMove } from './kanban-api';
import { failed, type CardResult } from './use-card-actions';
import { boardKey } from './query-keys';
import { latestMoves, writeQueueOf } from '@/lib/write-queue';

/**
 * Mover cartão de forma otimista: o cache muda na hora e o pedido entra na fila de escritas (um depois do outro,
 * na ordem em que foram feitos). Se o servidor recusar, só este cartão volta ao lugar de antes, a não
 * ser que haja outro movimento dele depois na fila (o "antes" já não vale). Em qualquer falha o quadro é buscado de
 * novo quando a fila esvazia.
 */
export function useCardMove(boardId: number) {
  const client = useQueryClient();
  const boardQueryKey = boardKey(boardId);
  const queue = writeQueueOf(client);
  const latest = latestMoves(client);
  const edit = (change: (lanes: KanbanBoard['lanes']) => KanbanBoard['lanes']) =>
    client.setQueryData<KanbanBoard>(boardQueryKey, (board) => board && { lanes: change(board.lanes) });

  async function moveCard(cardId: number, laneId: number, position: number): Promise<CardResult> {
    await client.cancelQueries({ queryKey: boardQueryKey });
    const lanes = client.getQueryData<KanbanBoard>(boardQueryKey)?.lanes ?? [];
    const before = locateCard(lanes, cardId);
    const card = lanes.flatMap((lane) => lane.cards).find((found) => found.id === cardId);
    if (!before || !card) return { ok: true };
    edit((current) => moveInLanes(current, cardId, laneId, position));
    const version = (latest.get(cardId) ?? 0) + 1;
    latest.set(cardId, version);
    try {
      await queue.enqueue(() => postMove(cardId, laneId, position));
      return { ok: true };
    } catch (error) {
      // Só volta ao lugar de antes se este for o último movimento do cartão; com outro depois dele na fila, o "antes"
      // já não vale, e o quadro do servidor (buscado de novo quando a fila esvazia) decide o lugar final.
      if (latest.get(cardId) === version) edit((current) => moveInLanes(current, cardId, before.laneId, before.index));
      queue.needsRefetch = true;
      return failed('mover', card.title, error);
    } finally {
      if (latest.get(cardId) === version) latest.delete(cardId);
      if (queue.idle && queue.needsRefetch) {
        queue.needsRefetch = false;
        void client.invalidateQueries({ queryKey: boardQueryKey });
      }
    }
  }

  return { moveCard };
}
