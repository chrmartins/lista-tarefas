'use client';

import { useEffect, useRef, useState } from 'react';
import type { KanbanBoard as Board } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CardDragChip } from '../arrastar/card-drag-chip';
import { useCardDrag } from '../arrastar/use-card-drag';
import { CardDialog } from '../cartao/card-dialog';
import { useCardFlow } from '../cartao/use-card-flow';
import { useBoard } from '../dados/use-board';
import { LOAD_ERROR } from '../dados/kanban-api';
import { NewLaneForm } from '../raia/new-lane-form';
import { useLaneFlow } from '../raia/use-lane-flow';
import { KanbanHeader } from './kanban-header';
import { KanbanToolbar } from './kanban-toolbar';
import { Lane } from './lane';

/** O quadro: carregando, erro com nova tentativa, ou a barra de ações e as raias lado a lado. */
export function KanbanBoard() {
  const { board, status, reload, createLane } = useBoard();

  if (status === 'loading') {
    return (
      <>
        <KanbanHeader />
        <div className="loading-area">
          <p role="status" aria-label="Carregando o quadro" className="loading-label">Carregando o quadro…</p>
          <div className="kanban-board" aria-hidden="true">
            {[0, 1, 2].map((i) => <div key={i} data-slot="lane-skeleton" className="kanban-lane kanban-lane-skeleton" />)}
          </div>
        </div>
      </>
    );
  }
  if (status === 'error' || !board) {
    return (
      <>
        <KanbanHeader />
        <Alert role="alert" className="load-error kanban-error">
          <p>{LOAD_ERROR}</p>
          <Button variant="filter" onClick={reload}>Tentar de novo</Button>
        </Alert>
      </>
    );
  }
  return <Lanes board={board} createLane={createLane} />;
}

/** O quadro carregado: cabeçalho com a barra, o campo de nova raia, as raias, o diálogo de cartão e as mensagens de erro. */
function Lanes({ board, createLane }: { board: Board; createLane: ReturnType<typeof useBoard>['createLane'] }) {
  const flow = useCardFlow(board);
  const laneFlow = useLaneFlow(board);
  const { drag, announcement, chipRef, onPointerDown } = useCardDrag({ onDrop: ({ cardId, laneId, position }) => flow.drop(cardId, laneId, position) });
  const [laneOpen, setLaneOpen] = useState(false);
  const laneButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Ao fechar o campo (Esc, "Cancelar" ou depois de criar) o foco volta ao botão da barra, que fica sempre no DOM.
  useEffect(() => {
    if (wasOpen.current && !laneOpen) laneButton.current?.focus();
    wasOpen.current = laneOpen;
  }, [laneOpen]);

  return (
    <>
      <KanbanHeader>
        <KanbanToolbar lanes={board.lanes} laneOpen={laneOpen} laneButton={laneButton} onNewLane={() => setLaneOpen(true)} onNewCard={flow.openNew} />
      </KanbanHeader>
      <NewLaneForm open={laneOpen} onOpenChange={setLaneOpen} onCreate={createLane} />
      <p role="status" className="sr-only">{announcement || flow.announcement}</p>
      <p aria-live="polite" className="sr-only">{laneFlow.announcement}</p>
      {flow.error && <Alert as="p" role="alert" className="kanban-alert kanban-card-error">{flow.error}</Alert>}
      {laneFlow.error && <Alert as="p" role="alert" className="kanban-alert kanban-card-error">{laneFlow.error}</Alert>}
      <div className="kanban-board" data-card-dragging={drag ? 'true' : undefined}>
        {board.lanes.map((lane) => <Lane key={lane.id} lane={lane} lanes={board.lanes} flow={laneFlow} drag={drag} locked={flow.open !== null} onCardPointerDown={onPointerDown} onOpenCard={flow.openEdit} onMoveCard={flow.move} />)}
      </div>
      {drag && <CardDragChip drag={drag} chipRef={chipRef} />}
      {flow.open?.kind === 'new' && <CardDialog lanes={board.lanes.filter((lane) => lane.id > 0).map(({ id, name }) => ({ id, name }))} onSave={flow.save} onClose={flow.close} />}
      {flow.open?.kind === 'edit' && flow.editedCard && (
        <CardDialog
          key={flow.editedCard.id}
          laneName={board.lanes.find((lane) => lane.cards.some((c) => c.id === flow.editedCard?.id))?.name}
          card={{ title: flow.editedCard.title, description: flow.editedCard.description ?? '' }}
          onSave={flow.save}
          onDelete={flow.remove}
          onClose={flow.close}
        />
      )}
    </>
  );
}
