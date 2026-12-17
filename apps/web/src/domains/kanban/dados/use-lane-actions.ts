import { useQueryClient } from '@tanstack/react-query';
import type { KanbanBoard, KanbanLane } from '@lista-tarefas/contracts';
import { patchLane, postMoveLane, RejectedError, removeLane } from './kanban-api';
import { boardKey, refreshProjects } from './query-keys';
import { writeQueueOf } from '@/lib/write-queue';

export type LaneResult = { ok: true } | { ok: false; message: string };

/** Mensagem visível da recusa: o texto do servidor nos 4xx, "Tente novamente" no resto; cita a raia pelo nome. */
function laneFailed(verb: string, name: string, error: unknown): LaneResult {
  const base = `Não foi possível ${verb} a raia “${name}”.`;
  return { ok: false, message: error instanceof RejectedError ? `${base} ${error.message}` : `${base} Tente novamente.` };
}

/** Põe a raia no índice `position` (contado sem ela), como o servidor faz. */
export function moveLaneIn(lanes: KanbanLane[], laneId: number, position: number): KanbanLane[] {
  const lane = lanes.find((found) => found.id === laneId);
  if (!lane) return lanes;
  const rest = lanes.filter((found) => found.id !== laneId);
  rest.splice(Math.min(position, rest.length), 0, lane);
  return rest;
}

/**
 * Renomear, mover e apagar raia de forma otimista: o cache muda na hora e o pedido entra na fila de escritas do quadro
 * (a mesma dos cartões). Se o servidor recusar, só o que esta ação mexeu volta; se havia outras escritas na fila ou o
 * erro foi 404, o quadro é buscado de novo quando a fila esvazia, para a tela nunca divergir do servidor.
 */
export function useLaneActions(boardId: number) {
  const client = useQueryClient();
  const boardQueryKey = boardKey(boardId);
  const queue = writeQueueOf(client);
  const edit = (change: (lanes: KanbanLane[]) => KanbanLane[]) =>
    client.setQueryData<KanbanBoard>(boardQueryKey, (board) => board && { lanes: change(board.lanes) });
  const lanesNow = () => client.getQueryData<KanbanBoard>(boardQueryKey)?.lanes ?? [];

  async function write(verb: string, name: string, request: () => Promise<void>, revert: () => void): Promise<LaneResult> {
    try {
      await queue.enqueue(request);
      return { ok: true };
    } catch (error) {
      revert();
      if (!queue.idle || (error instanceof RejectedError && error.status === 404)) queue.needsRefetch = true;
      return laneFailed(verb, name, error);
    } finally {
      if (queue.idle && queue.needsRefetch) {
        queue.needsRefetch = false;
        void client.invalidateQueries({ queryKey: boardQueryKey });
      }
    }
  }

  async function renameLane(id: number, name: string): Promise<LaneResult> {
    await client.cancelQueries({ queryKey: boardQueryKey });
    const before = lanesNow().find((lane) => lane.id === id)?.name;
    if (before === undefined || before === name) return { ok: true };
    const rename = (from: string, to: string) => edit((lanes) => lanes.map((lane) => (lane.id === id && lane.name === from ? { ...lane, name: to } : lane)));
    rename(before, name);
    return write('renomear', before, () => patchLane(id, name), () => rename(name, before));
  }

  async function moveLane(id: number, position: number): Promise<LaneResult> {
    await client.cancelQueries({ queryKey: boardQueryKey });
    const lanes = lanesNow();
    const from = lanes.findIndex((lane) => lane.id === id);
    if (from < 0 || from === position) return { ok: true };
    edit((current) => moveLaneIn(current, id, position));
    return write('mover', lanes[from]!.name, () => postMoveLane(id, position), () => edit((current) => moveLaneIn(current, id, from)));
  }

  /** Apagar (com os cartões levados ao fim de `moveCardsTo`). A raia some do cache antes do pedido: um segundo pedido para a mesma raia não acha o que apagar. */
  async function deleteLane(id: number, moveCardsTo?: number): Promise<LaneResult> {
    await client.cancelQueries({ queryKey: boardQueryKey });
    const lanes = lanesNow();
    const index = lanes.findIndex((lane) => lane.id === id);
    const lane = lanes[index];
    if (!lane) return { ok: true };
    const movedIds = new Set(moveCardsTo === undefined ? [] : lane.cards.map((card) => card.id));
    edit((current) => current
      .filter((found) => found.id !== id)
      .map((found) => (found.id === moveCardsTo ? { ...found, cards: [...found.cards, ...lane.cards] } : found)));
    const result = await write('apagar', lane.name, () => removeLane(id, moveCardsTo), () => edit((current) => {
      const restored = current.map((found) => (found.id === moveCardsTo ? { ...found, cards: found.cards.filter((card) => !movedIds.has(card.id)) } : found));
      restored.splice(Math.min(index, restored.length), 0, lane);
      return restored;
    }));
    if (result.ok) refreshProjects(client);
    return result;
  }

  return { renameLane, moveLane, deleteLane };
}
