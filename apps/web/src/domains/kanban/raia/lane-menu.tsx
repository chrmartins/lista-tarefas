import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { MenuButton } from '@/components/menu-button';

export const LAST_LANE_REASON = 'O quadro precisa ter ao menos uma raia';

export type LaneMenuActions = {
  onRename: () => void;
  onMove: (direction: 'left' | 'right') => void;
  onDelete: () => void;
};

/**
 * O menu da raia ("Ações da raia", ⋯, sempre à vista no cabeçalho): Renomear, Mover para a esquerda/direita
 * (desabilitados nas pontas, não escondidos) e Apagar raia (desabilitado, com o motivo escrito no menu, na última raia).
 */
export function LaneMenu({ laneId, canMoveLeft, canMoveRight, canDelete, onRename, onMove, onDelete }: LaneMenuActions & {
  laneId: number;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  canDelete: boolean;
}) {
  const reasonId = useId();
  return (
    <div className="kanban-lane-menu" data-lane-menu={laneId}>
      <MenuButton floating label={<span aria-hidden="true">⋯</span>} accessibleLabel="Ações da raia">
        {(close) => {
          const act = (action: () => void) => () => {
            close();
            action();
          };
          return (
            <div className="kanban-menu-items">
              <Button variant="ghost" className="kanban-menu-item" onClick={act(onRename)}>Renomear</Button>
              <Button variant="ghost" className="kanban-menu-item" disabled={!canMoveLeft} onClick={act(() => onMove('left'))}>Mover para a esquerda</Button>
              <Button variant="ghost" className="kanban-menu-item" disabled={!canMoveRight} onClick={act(() => onMove('right'))}>Mover para a direita</Button>
              <Button variant="destructive" className="kanban-menu-item" disabled={!canDelete} aria-describedby={canDelete ? undefined : reasonId} onClick={act(onDelete)}>Apagar raia</Button>
              {!canDelete && <p id={reasonId} className="kanban-menu-reason">{LAST_LANE_REASON}</p>}
            </div>
          );
        }}
      </MenuButton>
    </div>
  );
}
