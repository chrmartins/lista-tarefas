import { Button } from '@/components/ui/button';
import { MenuButton } from '@/components/menu-button';

export type MoveRequest = { cardId: number; laneId: number; position: number; announcement: string };

/**
 * O menu do cartão ("Ações do cartão", ⋯): "Mover para <raia>" (um item por outra raia; entra no fim), "Subir" e "Descer"
 * (um passo; desabilitados nas pontas, não escondidos). Fica fora do botão que abre o cartão: dois botões irmãos.
 */
export function CardMenu({ cardId, laneId, index, count, otherLanes, onMove }: {
  cardId: number;
  laneId: number;
  index: number;
  count: number;
  otherLanes: Array<{ id: number; name: string; count: number }>;
  onMove: (request: MoveRequest) => void;
}) {
  return (
    <div className="kanban-card-menu" data-card-menu={cardId}>
      <MenuButton floating label={<span aria-hidden="true">⋯</span>} accessibleLabel="Ações do cartão">
        {(close) => {
          const move = (request: MoveRequest) => {
            close();
            onMove(request);
          };
          return (
            <div className="kanban-menu-items">
              {otherLanes.map((lane) => (
                <Button
                  key={lane.id}
                  variant="ghost"
                  className="kanban-menu-item"
                  onClick={() => move({ cardId, laneId: lane.id, position: lane.count, announcement: `Cartão movido para ${lane.name}` })}
                >
                  Mover para {lane.name}
                </Button>
              ))}
              <Button
                variant="ghost"
                className="kanban-menu-item"
                disabled={index === 0}
                onClick={() => move({ cardId, laneId, position: index - 1, announcement: 'Cartão movido para cima' })}
              >
                Subir
              </Button>
              <Button
                variant="ghost"
                className="kanban-menu-item"
                disabled={index === count - 1}
                onClick={() => move({ cardId, laneId, position: index + 1, announcement: 'Cartão movido para baixo' })}
              >
                Descer
              </Button>
            </div>
          );
        }}
      </MenuButton>
    </div>
  );
}
