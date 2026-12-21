import { useId } from 'react';
import type { KanbanLane } from '@lista-tarefas/contracts';
import { useModoLeitura } from '@/domains/conta';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { CardInfo, DragState } from '../arrastar/use-card-drag';
import { CardItem } from '../cartao/card-item';
import type { MoveRequest } from '../cartao/card-menu';
import { DeleteLaneConfirm } from '../raia/delete-lane-confirm';
import { LaneMenu } from '../raia/lane-menu';
import { RenameLane } from '../raia/rename-lane';
import type { useLaneFlow } from '../raia/use-lane-flow';

const countFormat = new Intl.NumberFormat('pt-BR');

/** Uma raia: região com o nome, a contagem de cartões (na descrição), o menu ⋯ e os cartões na ordem. */
export function Lane({ lane, lanes, flow, drag, locked, onCardPointerDown, onOpenCard, onMoveCard }: {
  lane: KanbanLane;
  /** Todas as raias do quadro, para o "Mover para" dos cartões e o menu da raia. */
  lanes: KanbanLane[];
  flow: ReturnType<typeof useLaneFlow>;
  drag: DragState | null;
  /** Há um diálogo de cartão aberto: nenhum cartão é arrastável. */
  locked: boolean;
  onCardPointerDown: (event: ReactPointerEvent<HTMLElement>, info: CardInfo, canDrag: boolean) => void;
  onOpenCard: (cardId: number) => void;
  onMoveCard: (request: MoveRequest) => void;
}) {
  const leitura = useModoLeitura();
  const titleId = useId();
  const countId = useId();
  const total = lane.cards.length;
  const index = lanes.indexOf(lane);
  // Raia otimista (id negativo) ainda não existe no servidor: não é destino.
  const others = lanes.filter((other) => other.id !== lane.id && other.id > 0);
  const otherLanes = others.map((other) => ({ id: other.id, name: other.name, count: other.cards.length }));
  const mode = flow.mode?.laneId === lane.id ? flow.mode.kind : null;
  const slot = drag?.slot?.laneId === lane.id ? drag.slot.index : null;
  const canDrag = mode === null && !locked && lane.id > 0 && !leitura;
  return (
    <section
      className="kanban-lane"
      data-lane-id={lane.id}
      data-drop-over={drag?.overLaneId === lane.id || undefined}
      aria-labelledby={titleId}
      aria-describedby={countId}
    >
      <header className="kanban-lane-header">
        {mode === 'rename' ? (
          <>
            <h3 id={titleId} hidden>{lane.name}</h3>
            <RenameLane name={lane.name} onSave={(name) => flow.rename(lane.id, name)} onCancel={() => flow.cancel(lane.id)} />
          </>
        ) : (
          <h3 id={titleId} className="kanban-lane-name">{lane.name}</h3>
        )}
        <span id={countId} className="kanban-lane-count">
          {countFormat.format(total)}{' '}
          <span className="sr-only">{total === 1 ? 'cartão' : 'cartões'}</span>
        </span>
        {lane.id > 0 && mode !== 'rename' && !leitura && (
          <LaneMenu
            laneId={lane.id}
            canMoveLeft={index > 0}
            canMoveRight={index < lanes.length - 1 && (lanes[index + 1]?.id ?? 0) > 0}
            canDelete={others.length > 0}
            onRename={() => flow.startRename(lane.id)}
            onMove={(direction) => flow.move(lane.id, direction)}
            onDelete={() => flow.startDelete(lane.id)}
          />
        )}
      </header>
      {mode === 'delete' && (
        <DeleteLaneConfirm
          name={lane.name}
          count={total}
          targets={others.map((other) => ({ id: other.id, name: other.name }))}
          onConfirm={(moveCardsTo) => flow.confirmDelete(lane.id, moveCardsTo)}
          onCancel={() => flow.cancel(lane.id)}
        />
      )}
      {total === 0 && slot === null ? (
        <p className="kanban-lane-empty">Nenhum cartão</p>
      ) : (
        <ul className="kanban-cards">
          {lane.cards.flatMap((card, cardIndex) => {
            // O índice de queda conta sem o cartão arrastado: o espaço entra antes do cartão que está nessa posição.
            const others = lane.cards.slice(0, cardIndex).filter((other) => other.id !== drag?.cardId).length;
            const item = (
              <CardItem
                key={card.id}
                card={card}
                laneId={lane.id}
                index={cardIndex}
                count={total}
                otherLanes={otherLanes}
                dragging={drag?.cardId === card.id}
                canDrag={canDrag}
                onPointerDown={onCardPointerDown}
                onOpen={onOpenCard}
                onMove={onMoveCard}
              />
            );
            return slot !== null && card.id !== drag?.cardId && others === slot ? [dropSlot(drag!.height), item] : [item];
          })}
          {slot !== null && slot >= lane.cards.filter((other) => other.id !== drag?.cardId).length && dropSlot(drag!.height)}
        </ul>
      )}
    </section>
  );
}

/** O espaço tracejado do tamanho do cartão, no ponto onde ele vai cair; some para leitores de tela. */
function dropSlot(height: number) {
  return <li key="drop-slot" className="kanban-drop-slot" aria-hidden="true" style={{ height }} />;
}
