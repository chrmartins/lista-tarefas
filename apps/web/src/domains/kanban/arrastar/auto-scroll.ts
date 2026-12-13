export const EDGE_PX = 48;
const MAX_STEP_PX = 16;

/** Quanto rolar por quadro: 0 longe da borda, até `MAX_STEP_PX` colado nela (negativo = para trás). */
export function edgeStep(pos: number, start: number, end: number): number {
  if (pos - start < EDGE_PX) return -Math.ceil(MAX_STEP_PX * Math.min(1, (EDGE_PX - Math.max(0, pos - start)) / EDGE_PX));
  if (end - pos < EDGE_PX) return Math.ceil(MAX_STEP_PX * Math.min(1, (EDGE_PX - Math.max(0, end - pos)) / EDGE_PX));
  return 0;
}

/**
 * Auto-rolagem durante o arrasto: a cada quadro, perto das bordas laterais do quadro rola o quadro na horizontal e perto
 * do topo e da base da janela rola a página. `point()` devolve o ponteiro atual; `onScrolled` recalcula o destino.
 */
export function startAutoScroll(board: HTMLElement | null, point: () => { x: number; y: number }, onScrolled: () => void): () => void {
  let frame = 0;
  const tick = () => {
    const { x, y } = point();
    let moved = false;
    if (board) {
      const rect = board.getBoundingClientRect();
      const step = edgeStep(x, rect.left, rect.right);
      if (step !== 0) {
        const before = board.scrollLeft;
        board.scrollLeft = before + step;
        moved = board.scrollLeft !== before;
      }
    }
    const vertical = edgeStep(y, 0, window.innerHeight);
    if (vertical !== 0) {
      const before = window.scrollY;
      window.scrollBy(0, vertical);
      moved = moved || window.scrollY !== before;
    }
    if (moved) onScrolled();
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
