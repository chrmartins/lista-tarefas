import { useId } from 'react';
import type { NoteColor } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { MenuButton } from '@/components/menu-button';
import { NOTE_PRESETS, type NotePreset } from '../lib/geometria';
import type { MoveWhere } from '../quadro/use-mural-flow';
import { ColorSwatches } from './color-swatches';

/** O recado na grade: o índice entre os salvos, quantos são e o movimento escolhido. */
export type NoteOrder = { index: number; count: number; onMove: (where: MoveWhere, index: number) => void };

/**
 * O ⋯ "Ações do recado", na faixa de cola, sempre à vista: "Mover para frente" e "Tamanho" (Pequeno, Médio, Grande; o
 * atual com `aria-pressed`) ou, na grade (`order`), "Mover para o início", "Subir" e "Descer" (desabilitados nas
 * pontas); depois "Mudar cor" (as cinco cores; o menu fica aberto para a pessoa ver a cor marcada) e "Excluir". Os itens que agem e saem fecham o menu com o foco de volta no ⋯. O painel é absoluto dentro do recado (que
 * sobe por cima dos outros enquanto ele está aberto): o recado inclinado seria o ponto de referência de um painel `fixed`.
 */
export function NoteMenu({ color, width, height, order, onFront, onPreset, onColor, onDelete, onOpenChange }: {
  color: NoteColor;
  width: number;
  height: number;
  order: NoteOrder | null;
  onFront: () => void;
  onPreset: (preset: NotePreset) => void;
  onColor: (color: NoteColor) => void;
  onDelete: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const colorLabel = useId();
  return (
    <MenuButton className="note-menu" label={<span aria-hidden="true">⋯</span>} accessibleLabel="Ações do recado" onOpenChange={onOpenChange}>
      {(close) => (
        <div className="note-menu-items">
          {order ? <OrderItems order={order} close={close} /> : <FreeItems width={width} height={height} close={close} onFront={onFront} onPreset={onPreset} />}
          <p id={colorLabel} className="note-menu-label">Mudar cor</p>
          <ColorSwatches color={color} onChange={onColor} aria-labelledby={colorLabel} />
          <Button
            variant="ghost"
            className="note-menu-item note-danger"
            onClick={() => {
              close();
              onDelete();
            }}
          >
            Excluir
          </Button>
        </div>
      )}
    </MenuButton>
  );
}

const ORDER_ITEMS: Array<{ where: MoveWhere; label: string }> = [
  { where: 'first', label: 'Mover para o início' },
  { where: 'up', label: 'Subir' },
  { where: 'down', label: 'Descer' },
];

/** Os itens de ordem da grade: o primeiro não sobe nem vai ao início, o último não desce (desabilitados, à vista). */
function OrderItems({ order, close }: { order: NoteOrder; close: () => void }) {
  return ORDER_ITEMS.map(({ where, label }) => (
    <Button
      key={where}
      variant="ghost"
      className="note-menu-item"
      disabled={where === 'down' ? order.index >= order.count - 1 : order.index <= 0}
      onClick={() => {
        close();
        order.onMove(where, order.index);
      }}
    >
      {label}
    </Button>
  ));
}

/** Os itens do mural livre: "Mover para frente" e "Tamanho" (o atual com `aria-pressed`). */
function FreeItems({ width, height, close, onFront, onPreset }: {
  width: number;
  height: number;
  close: () => void;
  onFront: () => void;
  onPreset: (preset: NotePreset) => void;
}) {
  const sizeLabel = useId();
  return (
    <>
      <Button
        variant="ghost"
        className="note-menu-item"
        onClick={() => {
          close();
          onFront();
        }}
      >
        Mover para frente
      </Button>
      <p id={sizeLabel} className="note-menu-label">Tamanho</p>
      <div role="group" className="note-sizes" aria-labelledby={sizeLabel}>
        {NOTE_PRESETS.map((preset) => (
          <Button
            key={preset.name}
            variant="ghost"
            className="note-menu-item note-size"
            aria-pressed={preset.width === width && preset.height === height}
            onClick={() => {
              close();
              onPreset(preset);
            }}
          >
            {preset.name}
          </Button>
        ))}
      </div>
    </>
  );
}
