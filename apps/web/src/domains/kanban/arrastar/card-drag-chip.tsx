import { useEffect, useRef, type RefObject } from 'react';
import { prefersReducedMotion } from '@/lib/drag';
import type { DragState } from './use-card-drag';

/** A ficha com o título que acompanha o ponteiro; some para leitores de tela (o aviso `role="status"` fala por ela). */
export function CardDragChip({ drag, chipRef }: { drag: DragState; chipRef: RefObject<HTMLDivElement | null> }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  // Levantar: a ficha cresce até o tamanho final. Com movimento reduzido nenhuma animação é criada.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || prefersReducedMotion() || typeof body.animate !== 'function') return;
    body.animate(
      [{ opacity: 0.72, transform: 'scale(0.92) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(-1.2deg)' }],
      { duration: 140, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }, []);
  return (
    <div
      ref={chipRef}
      className="kanban-drag-chip"
      data-has-target={Boolean(drag.slot) || undefined}
      style={{ transform: `translate3d(${drag.x}px, ${drag.y}px, 0)` }}
      aria-hidden="true"
    >
      <div ref={bodyRef} className="kanban-drag-chip-body">
        <span className="kanban-drag-chip-title">{drag.title}</span>
      </div>
    </div>
  );
}
