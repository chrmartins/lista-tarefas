import { useId } from 'react';
import { NOTE_COLORS, type NoteColor } from '@lista-tarefas/contracts';
import { ActionMenu } from '@/components/menu-button';
import { DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
import { NOTE_PRESETS, type NotePreset } from '../lib/geometria';
import type { MoveWhere } from '../quadro/use-mural-flow';
import { COLOR_NAMES } from './color-swatches';

/** O recado na grade: o índice entre os salvos, quantos são e o movimento escolhido. */
export type NoteOrder = { index: number; count: number; onMove: (where: MoveWhere, index: number) => void };

/**
 * O ⋯ "Ações do recado", na faixa de cola, sempre à vista: "Mover para frente" e "Tamanho" (Pequeno, Médio, Grande; o
 * atual com `aria-pressed`) ou, na grade (`order`), "Mover para o início", "Subir" e "Descer" (desabilitados nas
 * pontas); depois "Mudar cor" (as cinco cores; o menu fica aberto para a pessoa ver a cor marcada) e "Excluir". Os itens que agem e saem fecham o menu com o foco de volta no ⋯.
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
    <ActionMenu className="note-menu" contentClassName="note-menu-panel" label={<span aria-hidden="true">⋯</span>} accessibleLabel="Ações do recado" onOpenChange={onOpenChange}>
      {order ? <OrderItems order={order} /> : <FreeItems width={width} height={height} onFront={onFront} onPreset={onPreset} />}
      <p id={colorLabel} className="note-menu-label">Mudar cor</p>
      <DropdownMenuRadioGroup className="note-swatches" aria-labelledby={colorLabel} value={color} onValueChange={(value) => onColor(value as NoteColor)}>
        {NOTE_COLORS.map((option) => (
          <DropdownMenuRadioItem key={option} value={option} className="note-swatch" data-color={option} aria-label={`Cor ${COLOR_NAMES[option]}`} />
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuItem variant="destructive" className="note-menu-item note-danger" onClick={onDelete}>Excluir</DropdownMenuItem>
    </ActionMenu>
  );
}

const ORDER_ITEMS: Array<{ where: MoveWhere; label: string }> = [
  { where: 'first', label: 'Mover para o início' },
  { where: 'up', label: 'Subir' },
  { where: 'down', label: 'Descer' },
];

/** Os itens de ordem da grade: o primeiro não sobe nem vai ao início, o último não desce (desabilitados, à vista). */
function OrderItems({ order }: { order: NoteOrder }) {
  return ORDER_ITEMS.map(({ where, label }) => (
    <DropdownMenuItem
      key={where}
      className="note-menu-item"
      disabled={where === 'down' ? order.index >= order.count - 1 : order.index <= 0}
      onClick={() => order.onMove(where, order.index)}
    >
      {label}
    </DropdownMenuItem>
  ));
}

/** Os itens do mural livre: "Mover para frente" e "Tamanho" (o atual marcado). */
function FreeItems({ width, height, onFront, onPreset }: {
  width: number;
  height: number;
  onFront: () => void;
  onPreset: (preset: NotePreset) => void;
}) {
  const sizeLabel = useId();
  const current = NOTE_PRESETS.find((preset) => preset.width === width && preset.height === height)?.name ?? '';
  return (
    <>
      <DropdownMenuItem className="note-menu-item" onClick={onFront}>Mover para frente</DropdownMenuItem>
      <p id={sizeLabel} className="note-menu-label">Tamanho</p>
      <DropdownMenuRadioGroup
        className="note-sizes"
        aria-labelledby={sizeLabel}
        value={current}
        onValueChange={(name) => onPreset(NOTE_PRESETS.find((preset) => preset.name === name)!)}
      >
        {NOTE_PRESETS.map((preset) => (
          <DropdownMenuRadioItem key={preset.name} value={preset.name} closeOnClick className="note-menu-item note-size">
            {preset.name}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  );
}
