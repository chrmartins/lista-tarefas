import { useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import type { KanbanBoard, KanbanCard, KanbanLane } from '@lista-tarefas/contracts';
import { patchCard, postCard, RejectedError, removeCard } from './kanban-api';
import { boardKey, refreshProjects } from './query-keys';

export type CardValues = { title: string; description: string };
export type CardResult = { ok: true } | { ok: false; message: string };

/** Mensagem visível da recusa: o texto do servidor nos 4xx, "Tente novamente" no resto; cita o cartão pelo título. */
export function failed(verb: string, title: string, error: unknown): CardResult {
  const base = `Não foi possível ${verb} o cartão “${title}”.`;
  return { ok: false, message: error instanceof RejectedError ? `${base} ${error.message}` : `${base} Tente novamente.` };
}

/** Criar, editar e excluir cartão de forma otimista; se o servidor recusar, o quadro volta ao que era. */
export function useCardActions(boardId: number) {
  const client = useQueryClient();
  const boardQueryKey = boardKey(boardId);
  const tempId = useRef(0);

  async function edit(change: (lanes: KanbanLane[]) => KanbanLane[]) {
    await client.cancelQueries({ queryKey: boardQueryKey });
    client.setQueryData<KanbanBoard>(boardQueryKey, (board) => board && { lanes: change(board.lanes) });
  }
  const mapCard = (lanes: KanbanLane[], id: number, map: (card: KanbanCard) => KanbanCard) =>
    lanes.map((lane) => ({ ...lane, cards: lane.cards.map((card) => (card.id === id ? map(card) : card)) }));
  const findCard = (id: number) => client.getQueryData<KanbanBoard>(boardQueryKey)?.lanes
    .flatMap((lane, laneIndex) => lane.cards.map((card, index) => ({ card, laneIndex, laneId: lane.id, index })))
    .find((found) => found.card.id === id);

  async function createCard(laneId: number, values: CardValues): Promise<CardResult> {
    const id = --tempId.current;
    const temp: KanbanCard = { id, title: values.title, ...(values.description ? { description: values.description } : {}), createdAt: new Date().toISOString() };
    try {
      await edit((lanes) => lanes.map((lane) => (lane.id === laneId ? { ...lane, cards: [...lane.cards, temp] } : lane)));
      const created = await postCard(laneId, { title: values.title, ...(values.description ? { description: values.description } : {}) });
      await edit((lanes) => mapCard(lanes, id, (card) => ({ ...card, id: created.id, title: created.title, ...(created.description ? { description: created.description } : {}) })));
      refreshProjects(client);
      return { ok: true };
    } catch (error) {
      await edit((lanes) => lanes.map((lane) => ({ ...lane, cards: lane.cards.filter((card) => card.id !== id) })));
      return failed('criar', values.title, error);
    }
  }

  async function updateCard(id: number, values: CardValues): Promise<CardResult> {
    const before = findCard(id)?.card;
    if (!before) return { ok: true };
    const changes = {
      ...(values.title !== before.title ? { title: values.title } : {}),
      ...(values.description !== (before.description ?? '') ? { description: values.description } : {}),
    };
    if (Object.keys(changes).length === 0) return { ok: true };
    try {
      await edit((lanes) => mapCard(lanes, id, ({ description: _old, ...card }) => ({
        ...card,
        title: values.title,
        ...(values.description ? { description: values.description } : {}),
      })));
      await patchCard(id, changes);
      return { ok: true };
    } catch (error) {
      // Desfaz só os campos que esta edição mexeu.
      await edit((lanes) => mapCard(lanes, id, (card) => {
        const { description: _current, ...rest } = card;
        const description = 'description' in changes ? before.description : card.description;
        return { ...rest, title: 'title' in changes ? before.title : card.title, ...(description ? { description } : {}) };
      }));
      return failed('salvar', before.title, error);
    }
  }

  async function deleteCard(id: number): Promise<CardResult> {
    const found = findCard(id);
    if (!found) return { ok: true };
    try {
      await edit((lanes) => lanes.map((lane) => ({ ...lane, cards: lane.cards.filter((card) => card.id !== id) })));
      await removeCard(id);
      refreshProjects(client);
      return { ok: true };
    } catch (error) {
      await edit((lanes) => lanes.map((lane) => {
        if (lane.id !== found.laneId) return lane;
        const cards = [...lane.cards];
        cards.splice(Math.min(found.index, cards.length), 0, found.card);
        return { ...lane, cards };
      }));
      return failed('excluir', found.card.title, error);
    }
  }

  return { createCard, updateCard, deleteCard };
}
