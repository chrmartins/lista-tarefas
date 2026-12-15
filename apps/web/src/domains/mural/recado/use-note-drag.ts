'use client';

import { useCallback, useEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { DRAG_THRESHOLD_PX } from '@/lib/drag';
import { clampPosition } from '../lib/geometria';
import { larguraDoMuralEmRem, remEmPx } from '../lib/medidas';

/** O clique que o navegador solta depois de um arrasto só é engolido se vier logo em seguida. */
const RESIDUAL_CLICK_MS = 500;

export type DragHandlers = {
  /** Onde o recado está desenhado agora (rem): o ponto de partida do arrasto. */
  origin: () => { x: number; y: number; width: number };
  /** O arrasto começou ou o ponteiro andou: a posição nova, já presa nas bordas. */
  onMove: (x: number, y: number) => void;
  /** Soltou depois de um arrasto de verdade. */
  onDrop: (x: number, y: number) => void;
  /** Esc, `pointercancel` ou a janela perdeu o foco: o recado volta ao lugar, sem pedido. */
  onCancel: () => void;
};

/**
 * Arrasto livre do recado com mouse ou caneta, pelo texto: começa depois de 6 px (até 6 px é clique e abre a edição);
 * o recado acompanha o ponteiro dentro do mural e, ao soltar, a posição vai para `onDrop`. O clique residual depois de um
 * arrasto (ou de um Esc no meio dele) não abre a edição. Toque nunca inicia arrasto.
 */
export function useNoteDrag(enabled: boolean, handlers: DragHandlers) {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });
  const detachRef = useRef<(() => void) | null>(null);
  const blockedAt = useRef<number | null>(null);

  useEffect(() => () => detachRef.current?.(), []);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    blockedAt.current = null;
    if (!enabled || event.button !== 0 || event.pointerType === 'touch') return;
    detachRef.current?.();
    const element = event.currentTarget;
    const start = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    const origin = handlersRef.current.origin();
    let active = false;
    let rem = 16;
    let largura: number | null = null;

    const position = (clientX: number, clientY: number) =>
      clampPosition(origin.x + (clientX - start.x) / rem, origin.y + (clientY - start.y) / rem, origin.width, largura);

    const finish = () => {
      detachRef.current?.();
      detachRef.current = null;
      if (active) blockedAt.current = Date.now();
    };

    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== start.pointerId) return;
      if (!active) {
        if (Math.hypot(move.clientX - start.x, move.clientY - start.y) <= DRAG_THRESHOLD_PX) return;
        active = true;
        rem = remEmPx();
        largura = larguraDoMuralEmRem(element);
        window.getSelection?.()?.removeAllRanges();
      }
      move.preventDefault();
      const next = position(move.clientX, move.clientY);
      handlersRef.current.onMove(next.x, next.y);
    };

    const onUp = (up: PointerEvent) => {
      if (up.pointerId !== start.pointerId) return;
      const wasActive = active;
      finish();
      if (!wasActive) return;
      const next = position(up.clientX, up.clientY);
      handlersRef.current.onDrop(next.x, next.y);
    };

    const cancel = () => {
      const wasActive = active;
      finish();
      if (wasActive) handlersRef.current.onCancel();
    };

    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== 'Escape' || !active) return;
      keyEvent.preventDefault();
      keyEvent.stopPropagation();
      cancel();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('blur', cancel);
    detachRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('blur', cancel);
    };
  }, [enabled]);

  /** Verdadeiro (e consome a marca) quando o clique é o residual de um arrasto: a edição não abre. */
  const swallowClick = useCallback((event: ReactMouseEvent) => {
    const at = blockedAt.current;
    blockedAt.current = null;
    if (at === null || Date.now() - at > RESIDUAL_CLICK_MS) return false;
    event.preventDefault();
    return true;
  }, []);

  return { onPointerDown, swallowClick };
}
