/** Peças puras do arrasto que a agenda e o Kanban repetem (cada domínio tem o seu gesto e a sua animação). */

/** Movimento mínimo antes de iniciar o arrasto, preservando cliques normais; no toque, passar disso antes de segurar é rolagem. */
export const DRAG_THRESHOLD_PX = 6;
export const CHIP_OFFSET_X = 14;
export const CHIP_OFFSET_Y = -18;
const VIEWPORT_MARGIN_PX = 8;

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Posição da ficha ao lado do ponteiro, sem sair da janela. */
export function clampChipPosition(clientX: number, clientY: number, chipEl: HTMLElement | null): { x: number; y: number } {
  const rawX = clientX + CHIP_OFFSET_X;
  const rawY = clientY + CHIP_OFFSET_Y;
  if (typeof window === 'undefined' || !window.innerWidth || !window.innerHeight) {
    return { x: rawX, y: rawY };
  }
  const width = chipEl?.offsetWidth || 220;
  const height = chipEl?.offsetHeight || 52;
  const maxX = Math.max(VIEWPORT_MARGIN_PX, window.innerWidth - width - VIEWPORT_MARGIN_PX);
  const maxY = Math.max(VIEWPORT_MARGIN_PX, window.innerHeight - height - VIEWPORT_MARGIN_PX);
  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN_PX, rawX), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN_PX, rawY), maxY),
  };
}
