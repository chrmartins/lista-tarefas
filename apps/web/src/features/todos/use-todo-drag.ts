'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { Todo } from '@lista-tarefas/contracts';
import { weekdayOf } from './filter-store';

/** Movimento mínimo antes de iniciar o arrasto, preservando cliques normais na linha e nos botões. */
const DRAG_THRESHOLD_PX = 6;
const CHIP_OFFSET_X = 14;
const CHIP_OFFSET_Y = -18;
const VIEWPORT_MARGIN_PX = 8;
const SHORT_WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export type DragChipState = {
  todo: Todo;
  targetDay: string | null;
  phase: 'dragging' | 'absorbing' | 'returning';
  x: number;
  y: number;
};

/** Rótulo curto de destino exibido ao vivo na ficha: "→ sex, 11/12". */
export function formatDropTargetLabel(day: string): string {
  const weekday = SHORT_WEEKDAYS[weekdayOf(day)];
  return `→ ${weekday}, ${day.slice(8, 10)}/${day.slice(5, 7)}`;
}

/** Campos, links, painel de detalhes e confirmação de exclusão mantêm clique e seleção próprios. */
export function isDragBlockedTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('input, select, textarea, a, .todo-details, .todo-row-confirm'));
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function findDropDayElement(clientX: number, clientY: number): HTMLElement | null {
  if (typeof document.elementFromPoint === 'function') {
    const hit = document.elementFromPoint(clientX, clientY);
    const target = hit?.closest<HTMLElement>('[data-drop-day]');
    if (target) return target;
  }
  for (const candidate of document.querySelectorAll<HTMLElement>('[data-drop-day]')) {
    const rect = candidate.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
      return candidate;
    }
  }
  return null;
}

function clampChipPosition(clientX: number, clientY: number, chipEl: HTMLElement | null): { x: number; y: number } {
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

type PendingGesture = {
  pointerId: number;
  todo: Todo;
  originEl: HTMLLIElement;
  startX: number;
  startY: number;
  active: boolean;
  chipX: number;
  chipY: number;
  targetDay: string | null;
  targetEl: HTMLElement | null;
};

export function useTodoDrag({
  updatingIds,
  isDirtyEditing,
  onDropTodo,
}: {
  updatingIds: Set<number>;
  isDirtyEditing: (id: number) => boolean;
  onDropTodo: (todo: Todo, targetDay: string) => void;
}) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropOverDay, setDropOverDay] = useState<string | null>(null);
  const [dragChip, setDragChip] = useState<DragChipState | null>(null);
  const chipRef = useRef<HTMLDivElement | null>(null);
  const chipBodyRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<PendingGesture | null>(null);
  const animationsRef = useRef(new Set<Animation>());
  const blockedClickOriginRef = useRef<HTMLElement | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);
  const updatingIdsRef = useRef(updatingIds);
  const onDropTodoRef = useRef(onDropTodo);

  useEffect(() => {
    updatingIdsRef.current = updatingIds;
    onDropTodoRef.current = onDropTodo;
  });

  const cancelActiveAnimations = useCallback(() => {
    for (const animation of animationsRef.current) animation.cancel();
    animationsRef.current.clear();
  }, []);

  const clearBodyDraggingFlag = useCallback(() => {
    if (typeof document !== 'undefined') delete document.body.dataset.todoDragging;
  }, []);

  const resetAll = useCallback(() => {
    cleanupListenersRef.current?.();
    cleanupListenersRef.current = null;
    gestureRef.current = null;
    cancelActiveAnimations();
    clearBodyDraggingFlag();
    setDraggingId(null);
    setDropOverDay(null);
    setDragChip(null);
  }, [cancelActiveAnimations, clearBodyDraggingFlag]);

  // Cancela animações imediatamente se a pessoa ativar preferência por movimento reduzido.
  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!preference) return;
    const onChange = () => {
      if (preference.matches) {
        cancelActiveAnimations();
        if (!gestureRef.current?.active) {
          setDraggingId(null);
          setDropOverDay(null);
          setDragChip(null);
        }
      }
    };
    preference.addEventListener('change', onChange);
    return () => {
      preference.removeEventListener('change', onChange);
    };
  }, [cancelActiveAnimations]);

  // Bloqueia apenas o clique sintético residual na própria linha de origem após um arrasto real (> 6 px).
  useEffect(() => {
    const onCaptureClick = (event: MouseEvent) => {
      const blockedOrigin = blockedClickOriginRef.current;
      if (!blockedOrigin) return;
      blockedClickOriginRef.current = null;
      if (event.detail > 0 && event.target instanceof Node && blockedOrigin.contains(event.target)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('click', onCaptureClick, true);
    return () => {
      window.removeEventListener('click', onCaptureClick, true);
      cleanupListenersRef.current?.();
      cancelActiveAnimations();
      clearBodyDraggingFlag();
    };
  }, [cancelActiveAnimations, clearBodyDraggingFlag]);

  const trackAnimation = useCallback((animation: Animation, onDone?: () => void) => {
    animationsRef.current.add(animation);
    let settled = false;
    const finish = (completed: boolean) => {
      if (settled) return;
      settled = true;
      animationsRef.current.delete(animation);
      if (completed) onDone?.();
    };
    void animation.finished.then(
      () => finish(true),
      () => finish(false),
    );
  }, []);

  const pulseTarget = useCallback((targetEl: HTMLElement) => {
    if (!targetEl.isConnected || prefersReducedMotion() || typeof targetEl.animate !== 'function') return;
    const peak = targetEl.classList.contains('week-day') ? 1.018 : 1.07;
    const pulse = targetEl.animate(
      [{ transform: 'scale(1)' }, { transform: `scale(${peak})` }, { transform: 'scale(1)' }],
      { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
    trackAnimation(pulse);
  }, [trackAnimation]);

  const animateChipSettle = useCallback((
    mode: 'absorb' | 'return',
    gesture: PendingGesture,
    destinationEl: HTMLElement | null,
  ) => {
    const chipEl = chipRef.current;
    const bodyEl = chipBodyRef.current;
    const canAnimate = Boolean(
      chipEl
      && bodyEl
      && destinationEl?.isConnected
      && !prefersReducedMotion()
      && typeof chipEl.animate === 'function'
      && typeof bodyEl.animate === 'function',
    );
    if (!canAnimate || !chipEl || !bodyEl || !destinationEl) {
      setDraggingId(null);
      setDropOverDay(null);
      setDragChip(null);
      if (mode === 'absorb' && destinationEl) pulseTarget(destinationEl);
      return;
    }

    const chipRect = chipEl.getBoundingClientRect();
    const destRect = destinationEl.getBoundingClientRect();
    const hasGeometry = chipRect.width > 0 && destRect.width > 0;
    if (!hasGeometry) {
      setDraggingId(null);
      setDropOverDay(null);
      setDragChip(null);
      return;
    }

    const endX = mode === 'absorb'
      ? destRect.left + destRect.width / 2 - chipRect.width / 2
      : destRect.left + Math.min(24, destRect.width / 4);
    const endY = destRect.top + (destRect.height - chipRect.height) / 2;
    const duration = mode === 'absorb' ? 200 : 180;

    setDropOverDay(null);
    if (mode === 'absorb') setDraggingId(null);
    setDragChip((current) => (current
      ? { ...current, x: gesture.chipX, y: gesture.chipY, phase: mode === 'absorb' ? 'absorbing' : 'returning' }
      : null));

    const moveAnim = chipEl.animate(
      [
        { transform: `translate3d(${gesture.chipX}px, ${gesture.chipY}px, 0)` },
        { transform: `translate3d(${endX}px, ${endY}px, 0)` },
      ],
      { duration, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' },
    );
    const bodyAnim = bodyEl.animate(
      [
        { transform: 'scale(1) rotate(-1.2deg)', opacity: 1 },
        { transform: mode === 'absorb' ? 'scale(0.32) rotate(0deg)' : 'scale(0.95) rotate(0deg)', opacity: 0 },
      ],
      { duration, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' },
    );
    trackAnimation(bodyAnim);
    trackAnimation(moveAnim, () => {
      setDraggingId(null);
      setDragChip(null);
      if (mode === 'absorb') pulseTarget(destinationEl);
    });
  }, [pulseTarget, trackAnimation]);

  const handleItemPointerDown = useCallback((
    event: ReactPointerEvent<HTMLLIElement>,
    todo: Todo,
    canDrag: boolean,
  ) => {
    blockedClickOriginRef.current = null;
    if (!canDrag || event.button !== 0 || event.pointerType === 'touch') return;
    if (isDragBlockedTarget(event.target) || isDirtyEditing(todo.id) || updatingIdsRef.current.has(todo.id)) return;

    // Se havia animação anterior terminando, limpa antes do novo gesto.
    cleanupListenersRef.current?.();
    cancelActiveAnimations();

    const originEl = event.currentTarget;
    const gesture: PendingGesture = {
      pointerId: event.pointerId,
      todo,
      originEl,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      chipX: event.clientX + CHIP_OFFSET_X,
      chipY: event.clientY + CHIP_OFFSET_Y,
      targetDay: null,
      targetEl: null,
    };
    gestureRef.current = gesture;

    const updateFromPointer = (clientX: number, clientY: number) => {
      const pos = clampChipPosition(clientX, clientY, chipRef.current);
      gesture.chipX = pos.x;
      gesture.chipY = pos.y;
      if (chipRef.current) {
        chipRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      }
      const hitEl = findDropDayElement(clientX, clientY);
      const hitDay = hitEl?.dataset.dropDay ?? null;
      const validDay = hitDay && hitDay !== todo.plannedDate && !updatingIdsRef.current.has(todo.id) ? hitDay : null;
      gesture.targetEl = validDay ? hitEl : null;
      if (gesture.targetDay !== validDay) {
        gesture.targetDay = validDay;
        setDropOverDay(validDay);
        setDragChip((current) => (current ? { ...current, targetDay: validDay, x: pos.x, y: pos.y } : null));
      }
    };

    const detach = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('blur', onCancel);
      cleanupListenersRef.current = null;
    };

    const finishCancel = () => {
      const current = gestureRef.current;
      detach();
      gestureRef.current = null;
      clearBodyDraggingFlag();
      if (!current?.active) return;
      blockedClickOriginRef.current = current.originEl;
      animateChipSettle('return', current, current.originEl);
    };

    function onPointerMove(moveEvent: PointerEvent) {
      if (moveEvent.pointerId !== gesture.pointerId) return;
      if (!gesture.active) {
        const distance = Math.hypot(moveEvent.clientX - gesture.startX, moveEvent.clientY - gesture.startY);
        if (distance < DRAG_THRESHOLD_PX) return;
        gesture.active = true;
        document.body.dataset.todoDragging = 'true';
        window.getSelection?.()?.removeAllRanges();
        const initialPos = clampChipPosition(moveEvent.clientX, moveEvent.clientY, null);
        gesture.chipX = initialPos.x;
        gesture.chipY = initialPos.y;
        setDraggingId(todo.id);
        setDragChip({
          todo,
          targetDay: null,
          phase: 'dragging',
          x: initialPos.x,
          y: initialPos.y,
        });
      }
      moveEvent.preventDefault();
      updateFromPointer(moveEvent.clientX, moveEvent.clientY);
    }

    function onPointerUp(upEvent: PointerEvent) {
      if (upEvent.pointerId !== gesture.pointerId) return;
      detach();
      gestureRef.current = null;
      clearBodyDraggingFlag();
      if (!gesture.active) return;

      blockedClickOriginRef.current = gesture.originEl;
      updateFromPointer(upEvent.clientX, upEvent.clientY);

      if (gesture.targetDay && !updatingIdsRef.current.has(todo.id) && gesture.targetDay !== todo.plannedDate) {
        const chosenDay = gesture.targetDay;
        const chosenEl = gesture.targetEl;
        onDropTodoRef.current(todo, chosenDay);
        animateChipSettle('absorb', gesture, chosenEl);
      } else {
        animateChipSettle('return', gesture, gesture.originEl);
      }
    }

    function onCancel() {
      finishCancel();
    }

    function onKeyDown(keyEvent: KeyboardEvent) {
      if (keyEvent.key !== 'Escape' || !gesture.active) return;
      keyEvent.preventDefault();
      keyEvent.stopPropagation();
      finishCancel();
    }

    cleanupListenersRef.current = detach;
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('blur', onCancel);
  }, [animateChipSettle, cancelActiveAnimations, clearBodyDraggingFlag, isDirtyEditing]);

  return {
    draggingId,
    dropOverDay,
    dragChip,
    chipRef,
    chipBodyRef,
    handleItemPointerDown,
    cancelDrag: resetAll,
  };
}
