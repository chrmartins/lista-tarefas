import { useId } from 'react';
import { ActionMenu } from '@/components/menu-button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';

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
      <ActionMenu label={<span aria-hidden="true">⋯</span>} accessibleLabel="Ações da raia">
        <DropdownMenuItem className="kanban-menu-item" onClick={onRename}>Renomear</DropdownMenuItem>
        <DropdownMenuItem className="kanban-menu-item" disabled={!canMoveLeft} onClick={() => onMove('left')}>Mover para a esquerda</DropdownMenuItem>
        <DropdownMenuItem className="kanban-menu-item" disabled={!canMoveRight} onClick={() => onMove('right')}>Mover para a direita</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" className="kanban-menu-item" disabled={!canDelete} aria-describedby={canDelete ? undefined : reasonId} onClick={onDelete}>Apagar raia</DropdownMenuItem>
        {!canDelete && <p id={reasonId} className="kanban-menu-reason">{LAST_LANE_REASON}</p>}
      </ActionMenu>
    </div>
  );
}
