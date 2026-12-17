'use client';

import { useEffect, useRef, useState } from 'react';
import type { KanbanBoard as Board, KanbanProject } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { CardDragChip } from '../arrastar/card-drag-chip';
import { useCardDrag } from '../arrastar/use-card-drag';
import { CardDialog } from '../cartao/card-dialog';
import { useCardFlow } from '../cartao/use-card-flow';
import { useBoard } from '../dados/use-board';
import { LOAD_ERROR } from '../dados/kanban-api';
import { useFocoNoTitulo } from '../projetos/foco-titulo';
import { ProjetoCabecalho } from '../projetos/projeto-cabecalho';
import { ProjetoNaoEncontrado } from '../projetos/projeto-nao-encontrado';
import { useProjects } from '../projetos/use-projects';
import { NewLaneForm } from '../raia/new-lane-form';
import { useLaneFlow } from '../raia/use-lane-flow';
import { BoardError, BoardLoading } from './board-states';
import { KanbanHeader } from './kanban-header';
import { KanbanToolbar } from './kanban-toolbar';
import { Lane } from './lane';

/** O quadro de um projeto: carregando, erro com nova tentativa, projeto que não existe, ou a barra de ações e as raias lado a lado. */
export function KanbanBoard({ boardId }: { boardId: number }) {
  const { board, status, reload, createLane } = useBoard(boardId);
  const { projects } = useProjects();
  // Excluir tira o projeto da lista na hora; o quadro guarda o último que viu para o cabeçalho não piscar até a resposta do servidor.
  const known = useRef<KanbanProject>(undefined);
  const project = projects?.find((item) => item.id === boardId) ?? known.current;
  known.current = project;
  const name = project?.name;

  if (status === 'not-found') return <ProjetoNaoEncontrado />;
  if (status === 'loading') return <BoardLoading name={name} />;
  if (status === 'error' || !board) return <BoardError message={LOAD_ERROR} onRetry={reload} name={name} />;
  return <Lanes boardId={boardId} project={project} board={board} createLane={createLane} />;
}

/** O quadro carregado: cabeçalho com a barra, o campo de nova raia, as raias, o diálogo de cartão e as mensagens de erro. */
function Lanes({ boardId, project, board, createLane }: { boardId: number; project?: KanbanProject; board: Board; createLane: ReturnType<typeof useBoard>['createLane'] }) {
  const flow = useCardFlow(boardId, board);
  const laneFlow = useLaneFlow(boardId, board);
  const { drag, announcement, chipRef, onPointerDown } = useCardDrag({ onDrop: ({ cardId, laneId, position }) => flow.drop(cardId, laneId, position) });
  const [laneOpen, setLaneOpen] = useState(false);
  const laneButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useFocoNoTitulo(boardId);

  // Ao fechar o campo (Esc, "Cancelar" ou depois de criar) o foco volta ao botão da barra, que fica sempre no DOM.
  useEffect(() => {
    if (wasOpen.current && !laneOpen) laneButton.current?.focus();
    wasOpen.current = laneOpen;
  }, [laneOpen]);

  const toolbar = <KanbanToolbar lanes={board.lanes} laneOpen={laneOpen} laneButton={laneButton} onNewLane={() => setLaneOpen(true)} onNewCard={flow.openNew} />;

  return (
    <>
      {project ? <ProjetoCabecalho project={project}>{toolbar}</ProjetoCabecalho> : <KanbanHeader>{toolbar}</KanbanHeader>}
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
