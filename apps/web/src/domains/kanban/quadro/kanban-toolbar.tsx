import { useId, type Ref } from 'react';
import { MAX_LANES, type KanbanLane } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { useModoLeitura } from '@/domains/conta';

/**
 * A barra de ações do quadro: "+ Nova raia" e "+ Novo cartão", nessa ordem. Os dois são fantasmas e, quando desabilitados,
 * o motivo fica escrito na tela, ligado ao botão (sem depender de foco ou hover).
 */
export function KanbanToolbar({ lanes, laneOpen, laneButton, onNewLane, onNewCard }: {
  lanes: KanbanLane[];
  laneOpen: boolean;
  laneButton: Ref<HTMLButtonElement>;
  onNewLane: () => void;
  onNewCard: () => void;
}) {
  const leitura = useModoLeitura();
  const limitId = useId();
  const emptyId = useId();
  const full = lanes.length >= MAX_LANES;
  const empty = lanes.length === 0;
  // Raia otimista (id negativo) ainda não existe no servidor: o cartão só pode ir para uma confirmada.
  const hasTarget = lanes.some((lane) => lane.id > 0);
  return (
    <div role="group" aria-label="Ações do quadro" className="kanban-toolbar">
      <div className="kanban-toolbar-item">
        <Button ref={laneButton} variant="ghost" className="kanban-toolbar-button" disabled={full || leitura} aria-expanded={laneOpen} aria-describedby={full ? limitId : undefined} onClick={onNewLane}>
          <span aria-hidden="true">+</span> Nova raia
        </Button>
        {full && <p id={limitId} className="kanban-limit">Limite de {MAX_LANES} raias</p>}
      </div>
      <div className="kanban-toolbar-item">
        <Button variant="ghost" className="kanban-toolbar-button" data-new-card disabled={!hasTarget || leitura} aria-describedby={empty ? emptyId : undefined} onClick={onNewCard}>
          <span aria-hidden="true">+</span> Novo cartão
        </Button>
        {empty && <p id={emptyId} className="kanban-limit">Crie uma raia primeiro</p>}
      </div>
    </div>
  );
}
