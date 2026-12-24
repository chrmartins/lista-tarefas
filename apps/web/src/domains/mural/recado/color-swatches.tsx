import { NOTE_COLORS, type NoteColor } from '@lista-tarefas/contracts';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export const COLOR_NAMES: Record<NoteColor, string> = { amarelo: 'Amarelo', rosa: 'Rosa', menta: 'Menta', ceu: 'Céu', pessego: 'Pêssego' };

/** As cinco cores do papel, num grupo: "Cor Amarelo"…, a atual com `aria-pressed="true"` e o ✓. */
export function ColorSwatches({ color, onChange, ...label }: {
  color: NoteColor;
  onChange: (color: NoteColor) => void;
} & ({ 'aria-label': string } | { 'aria-labelledby': string })) {
  return (
    <ToggleGroup className="note-swatches" spacing={0} value={[color]} onValueChange={([next]) => { if (next) onChange(next as NoteColor); }} {...label}>
      {NOTE_COLORS.map((option) => (
        <ToggleGroupItem key={option} value={option} className="note-swatch" data-color={option} aria-label={`Cor ${COLOR_NAMES[option]}`}>
          {option === color && (
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-check="">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          )}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
