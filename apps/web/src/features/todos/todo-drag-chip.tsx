import type { RefObject } from 'react';
import { formatDropTargetLabel, type DragChipState } from './use-todo-drag';

/** Ficha que segue o ponteiro durante o arrasto, com o destino ao vivo; some para leitores de tela. */
export function TodoDragChip({ dragChip, chipRef, chipBodyRef }: {
  dragChip: DragChipState;
  chipRef: RefObject<HTMLDivElement | null>;
  chipBodyRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={chipRef}
      className="todo-drag-chip"
      data-phase={dragChip.phase}
      data-has-target={Boolean(dragChip.targetDay) || undefined}
      style={{ transform: `translate3d(${dragChip.x}px, ${dragChip.y}px, 0)` }}
      aria-hidden="true"
    >
      <div ref={chipBodyRef} className="todo-drag-chip-body">
        <div className="todo-drag-chip-title-row">
          {dragChip.todo.priority === 'alta' && <span className="todo-drag-chip-high">▲</span>}
          <span className="todo-drag-chip-title">{dragChip.todo.title}</span>
        </div>
        <span className="todo-drag-chip-target">
          {dragChip.targetDay ? formatDropTargetLabel(dragChip.targetDay) : 'Arraste até outro dia'}
        </span>
      </div>
    </div>
  );
}
