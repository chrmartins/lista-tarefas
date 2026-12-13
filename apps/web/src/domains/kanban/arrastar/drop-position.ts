export type CardRect = { top: number; height: number };

/**
 * Índice de queda numa raia a partir da altura do ponteiro e das caixas dos cartões que ficam (sem o arrastado):
 * acima do ponto médio de um cartão = antes dele; abaixo de todos = no fim; raia vazia = 0.
 */
export function dropPosition(pointerY: number, cardRects: CardRect[]): number {
  return cardRects.filter((rect) => pointerY >= rect.top + rect.height / 2).length;
}

/** A raia sob o ponto (elemento `[data-lane-id]`) ou na coluna dela, ou `null` fora de qualquer raia. Raia otimista (id negativo) não recebe cartão. */
export function laneAt(x: number, y: number): HTMLElement | null {
  const valid = (el: HTMLElement | null | undefined) => (el && Number(el.dataset.laneId) > 0 ? el : null);
  if (typeof document.elementFromPoint === 'function') {
    const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-lane-id]');
    if (hit) return valid(hit);
  }
  // Raia mais baixa que o quadro (altura do conteúdo): a coluna dela, abaixo do último cartão, também é da raia.
  for (const candidate of document.querySelectorAll<HTMLElement>('[data-lane-id]')) {
    const rect = candidate.getBoundingClientRect();
    const board = candidate.closest('.kanban-board')?.getBoundingClientRect();
    const top = board ? Math.min(rect.top, board.top) : rect.top;
    const bottom = board ? Math.max(rect.bottom, board.bottom) : rect.bottom;
    if (rect.width > 0 && rect.height > 0 && x >= rect.left && x <= rect.right && y >= top && y <= bottom) {
      return valid(candidate);
    }
  }
  return null;
}
