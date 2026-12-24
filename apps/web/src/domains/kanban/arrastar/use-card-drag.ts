'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { clampChipPosition, DRAG_THRESHOLD_PX } from '@/lib/drag';
import { startAutoScroll } from './auto-scroll';
import { dropPosition, laneAt } from './drop-position';

/** Quanto o dedo precisa ficar parado sobre o cartão para o arrasto começar (antes disso, mexer é rolar o quadro). */
export const HOLD_MS = 300;
/** O clique que o navegador solta depois de um arrasto só é engolido se vier logo em seguida. */
const RESIDUAL_CLICK_MS = 500;

export type CardInfo = { cardId: number; title: string; laneId: number; index: number };
export type DropRequest = { cardId: number; laneId: number; position: number };
export type DragState = {
  cardId: number;
  title: string;
  /** Altura do cartão, para o espaço tracejado do destino. */
  height: number;
  /** A raia sob o ponteiro (destaque) e o ponto onde o cartão cairá (`null` = fica onde está). */
  overLaneId: number | null;
  slot: { laneId: number; index: number } | null;
  x: number;
  y: number;
};

/** Campos, links, o ⋯ com o menu aberto e o diálogo mantêm clique e seleção próprios: não iniciam arrasto. */
export function isDragBlockedTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('input, select, textarea, a, [role="combobox"], [role="listbox"], [role="menu"], .kanban-card-menu, dialog, [role="dialog"], [role="alertdialog"]'));
}

type Gesture = {
  pointerId: number;
  touch: boolean;
  info: CardInfo;
  originEl: HTMLElement;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  stopScroll: (() => void) | null;
  target: { laneId: number; index: number } | null;
};

/**
 * Arrasto de cartão por ponteiro. Mouse: começa depois de 6 px. Toque: começa segurando o cartão ~300 ms; se o dedo andar
 * mais de 6 px antes disso é rolagem e nada começa. Ativo, o quadro não rola com o dedo (só perto da borda, pela auto-rolagem).
 * O cartão fica no lugar (espaço tracejado) e a posição só vai ao cache no soltar; Esc, blur, pointercancel e soltar fora devolvem.
 */
export function useCardDrag({ onDrop }: { onDrop: (request: DropRequest) => void }) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const chipRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const detachRef = useRef<(() => void) | null>(null);
  const blockedClick = useRef<{ el: HTMLElement; at: number } | null>(null);
  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  });

  const end = useCallback(() => {
    const gesture = gestureRef.current;
    detachRef.current?.();
    detachRef.current = null;
    if (gesture?.timer) clearTimeout(gesture.timer);
    gesture?.stopScroll?.();
    gestureRef.current = null;
    delete document.body.dataset.cardDragging;
    setDrag(null);
    setAnnouncement('');
  }, []);

  // O clique sintético que o navegador solta depois de um arrasto real não abre o diálogo.
  useEffect(() => {
    const onCaptureClick = (event: MouseEvent) => {
      const blocked = blockedClick.current;
      if (!blocked) return;
      blockedClick.current = null;
      if (Date.now() - blocked.at < RESIDUAL_CLICK_MS && event.target instanceof Node && blocked.el.contains(event.target)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('click', onCaptureClick, true);
    return () => {
      window.removeEventListener('click', onCaptureClick, true);
      end();
    };
  }, [end]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>, info: CardInfo, canDrag: boolean) => {
    blockedClick.current = null;
    if (!canDrag || event.button !== 0 || isDragBlockedTarget(event.target)) return;
    end();
    const originEl = event.currentTarget;
    const gesture: Gesture = {
      pointerId: event.pointerId,
      touch: event.pointerType === 'touch',
      info,
      originEl,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      active: false,
      timer: null,
      stopScroll: null,
      target: null,
    };
    gestureRef.current = gesture;

    const track = () => {
      const pos = clampChipPosition(gesture.x, gesture.y, chipRef.current);
      if (chipRef.current) chipRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      const laneEl = laneAt(gesture.x, gesture.y);
      const laneId = laneEl ? Number(laneEl.dataset.laneId) : null;
      let target: Gesture['target'] = null;
      if (laneEl && laneId !== null) {
        const rects = [...laneEl.querySelectorAll<HTMLElement>('[data-card-row]:not([data-dragging])')].map((el) => el.getBoundingClientRect());
        const index = dropPosition(gesture.y, rects);
        if (laneId !== info.laneId || index !== info.index) target = { laneId, index };
      }
      gesture.target = target;
      setDrag((current) => current && { ...current, overLaneId: laneId, slot: target, x: pos.x, y: pos.y });
    };

    const activate = () => {
      gesture.active = true;
      gesture.timer = null;
      document.body.dataset.cardDragging = 'true';
      window.getSelection?.()?.removeAllRanges();
      const pos = clampChipPosition(gesture.x, gesture.y, null);
      setDrag({ cardId: info.cardId, title: info.title, height: originEl.getBoundingClientRect().height, overLaneId: null, slot: null, x: pos.x, y: pos.y });
      setAnnouncement(`${info.title}: cartão pego. Arraste até uma raia e solte.`);
      gesture.stopScroll = startAutoScroll(originEl.closest<HTMLElement>('.kanban-board'), () => ({ x: gesture.x, y: gesture.y }), track);
      track();
    };

    const residualClick = () => {
      blockedClick.current = { el: originEl, at: Date.now() };
    };

    const cancel = () => {
      if (gesture.active) residualClick();
      end();
    };

    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== gesture.pointerId) return;
      gesture.x = move.clientX;
      gesture.y = move.clientY;
      if (!gesture.active) {
        const distance = Math.hypot(gesture.x - gesture.startX, gesture.y - gesture.startY);
        if (gesture.touch) {
          if (distance > DRAG_THRESHOLD_PX) end(); // rolagem: nada de arrasto neste toque
          return;
        }
        if (distance < DRAG_THRESHOLD_PX) return;
        activate();
      }
      move.preventDefault();
      track();
    };

    const onUp = (up: PointerEvent) => {
      if (up.pointerId !== gesture.pointerId) return;
      if (!gesture.active) return end();
      gesture.x = up.clientX;
      gesture.y = up.clientY;
      track();
      const target = gesture.target;
      residualClick();
      end();
      if (target) onDropRef.current({ cardId: info.cardId, laneId: target.laneId, position: target.index });
    };

    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== 'Escape' || !gesture.active) return;
      keyEvent.preventDefault();
      keyEvent.stopPropagation();
      cancel();
    };
    const onTouchMove = (touch: TouchEvent) => {
      if (gesture.active && touch.cancelable) touch.preventDefault();
    };
    const onContextMenu = (menu: Event) => menu.preventDefault();

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('blur', cancel);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    if (gesture.touch) window.addEventListener('contextmenu', onContextMenu);
    detachRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('blur', cancel);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('contextmenu', onContextMenu);
    };
    if (gesture.touch) gesture.timer = setTimeout(activate, HOLD_MS);
  }, [end]);

  return { drag, announcement, chipRef: chipRef as RefObject<HTMLDivElement | null>, onPointerDown };
}
