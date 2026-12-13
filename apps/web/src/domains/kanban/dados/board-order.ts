import type { KanbanLane } from '@lista-tarefas/contracts';

/** Onde o cartão está: a raia e o índice dentro dela. */
export function locateCard(lanes: KanbanLane[], cardId: number): { laneId: number; index: number } | undefined {
  for (const lane of lanes) {
    const index = lane.cards.findIndex((card) => card.id === cardId);
    if (index >= 0) return { laneId: lane.id, index };
  }
  return undefined;
}

/** Tira o cartão de onde está e o põe na raia, no índice dado (contado sem ele), como o servidor faz. */
export function moveInLanes(lanes: KanbanLane[], cardId: number, laneId: number, position: number): KanbanLane[] {
  const card = lanes.flatMap((lane) => lane.cards).find((found) => found.id === cardId);
  if (!card || !lanes.some((lane) => lane.id === laneId)) return lanes;
  return lanes.map((lane) => {
    const cards = lane.cards.filter((found) => found.id !== cardId);
    if (lane.id === laneId) cards.splice(Math.min(position, cards.length), 0, card);
    return { ...lane, cards };
  });
}
