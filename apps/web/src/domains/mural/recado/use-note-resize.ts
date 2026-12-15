'use client';

import { useCallback, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { clampSize } from '../lib/geometria';
import { larguraDoMuralEmRem, remEmPx } from '../lib/medidas';

type Size = { width: number; height: number };

export type ResizeHandlers = {
  /** O recado agora (rem): o ponto de partida. */
  origin: () => { x: number; width: number; height: number };
  /** Puxando a alça: o tamanho novo, já nos limites (o primeiro chega no `pointerdown`, igual ao atual). */
  onLive: (size: Size) => void;
  /** Soltou a alça. */
  onDrop: (size: Size) => void;
  /** Esc, `pointercancel` ou a janela perdeu o foco: volta ao tamanho de antes, sem pedido. */
  onCancel: () => void;
  /** Uma seta com o foco na alça: quanto mudar (rem) e a largura do mural para o limite da borda. */
  onStep: (dw: number, dh: number, larguraDoMural: number | null) => void;
};

const SETAS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };

/**
 * A alça "Redimensionar recado": puxar com o mouse muda largura e altura livres, presas em 10x8 a 28x24rem e na borda
 * direita do mural (o recado não sai do lugar); com o foco nela, as setas mudam 1rem (Shift, 4rem).
 */
export function useNoteResize(handlers: ResizeHandlers) {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });
  const detachRef = useRef<(() => void) | null>(null);

  useEffect(() => () => {
    detachRef.current?.();
    delete document.body.dataset.noteResizing;
  }, []);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || event.pointerType === 'touch') return;
    event.preventDefault();
    event.stopPropagation();
    detachRef.current?.();
    const start = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    const origin = handlersRef.current.origin();
    const rem = remEmPx();
    const largura = larguraDoMuralEmRem(event.currentTarget);
    let size: Size = { width: origin.width, height: origin.height };
    document.body.dataset.noteResizing = 'true';
    handlersRef.current.onLive(size);

    const finish = () => {
      detachRef.current?.();
      detachRef.current = null;
      delete document.body.dataset.noteResizing;
    };
    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== start.pointerId) return;
      move.preventDefault();
      size = clampSize(origin.x, origin.width + (move.clientX - start.x) / rem, origin.height + (move.clientY - start.y) / rem, largura);
      handlersRef.current.onLive(size);
    };
    const onUp = (up: PointerEvent) => {
      if (up.pointerId !== start.pointerId) return;
      finish();
      if (size.width === origin.width && size.height === origin.height) handlersRef.current.onCancel();
      else handlersRef.current.onDrop(size);
    };
    const cancel = () => {
      finish();
      handlersRef.current.onCancel();
    };
    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== 'Escape') return;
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
  }, []);

  const onKeyDown = useCallback((event: ReactKeyboardEvent<HTMLElement>) => {
    const seta = SETAS[event.key];
    if (!seta) return;
    event.preventDefault();
    const passo = event.shiftKey ? 4 : 1;
    handlersRef.current.onStep(seta[0] * passo, seta[1] * passo, larguraDoMuralEmRem(event.currentTarget));
  }, []);

  return { onPointerDown, onKeyDown };
}
