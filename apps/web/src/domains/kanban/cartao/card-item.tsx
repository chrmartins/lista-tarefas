import type { KanbanCard } from '@lista-tarefas/contracts';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useModoLeitura } from '@/domains/conta';
import type { CardInfo } from '../arrastar/use-card-drag';
import { CardMenu, type MoveRequest } from './card-menu';

/**
 * O cartão: um botão com o título inteiro (quebra dentro da raia) que abre o diálogo.
 * Um ícone discreto de texto avisa que há descrição. Enquanto o servidor não confirmou a criação
 * (id temporário, negativo) ele ainda não abre nem tem menu: o id muda e o diálogo apontaria para um cartão que não existe.
 */
export function CardItem({ card, laneId, index, count, otherLanes, dragging, canDrag, onPointerDown, onOpen, onMove }: {
  card: KanbanCard;
  laneId: number;
  index: number;
  count: number;
  otherLanes: Array<{ id: number; name: string; count: number }>;
  /** Este cartão está sendo arrastado: fica no lugar como espaço tracejado. */
  dragging: boolean;
  canDrag: boolean;
  onPointerDown: (event: ReactPointerEvent<HTMLElement>, info: CardInfo, canDrag: boolean) => void;
  onOpen: (cardId: number) => void;
  onMove: (request: MoveRequest) => void;
}) {
  const pending = card.id < 0;
  const leitura = useModoLeitura();
  return (
    <li
      className="kanban-card-row"
      data-card-row=""
      data-draggable={canDrag || undefined}
      data-dragging={dragging || undefined}
      onPointerDown={(event) => onPointerDown(event, { cardId: card.id, title: card.title, laneId, index }, canDrag && !pending)}
    >
      <button
        type="button"
        className="kanban-card"
        data-card-id={card.id}
        aria-disabled={pending ? true : undefined}
        onClick={() => { if (!pending) onOpen(card.id); }}
      >
        <span className="kanban-card-title">{card.title}</span>
        {card.description && (
          <>
            <svg className="kanban-card-note" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M2 4h12M2 8h12M2 12h7" />
            </svg>
            <span className="sr-only">, com descrição</span>
          </>
        )}
      </button>
      {!pending && !leitura && <CardMenu cardId={card.id} laneId={laneId} index={index} count={count} otherLanes={otherLanes} onMove={onMove} />}
    </li>
  );
}
