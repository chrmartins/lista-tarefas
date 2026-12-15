import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { MAX_NOTE_TEXT_LENGTH, type NoteColor } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { ColorSwatches } from './color-swatches';

export type FinishHow = 'keyboard' | 'outside';

/**
 * A edição no próprio papel: o campo "Texto do recado" (280 caracteres, também ao colar) e, logo abaixo, a barra
 * "Edição do recado" com as cores, "Excluir" e "Pronto". Esc, Ctrl/⌘+Enter e "Pronto" fecham e devolvem o foco ao
 * texto; o clique fora do recado também fecha, sem mexer no foco. Enter quebra a linha.
 */
export function NoteEditor({ text, color, onText, onColor, onDelete, onFinish }: {
  text: string;
  color: NoteColor;
  onText: (text: string) => void;
  onColor: (color: NoteColor) => void;
  onDelete: () => void;
  onFinish: (how: FinishHow) => void;
}) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  });

  // Ao abrir: foco no campo com o cursor no fim, e a tela rola até o recado.
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.focus({ preventScroll: true });
    field.setSelectionRange(field.value.length, field.value.length);
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    field.closest('.note')?.scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, []);

  // A barra fica centralizada sob o recado, mas nunca sai do mural: encosta na borda quando o recado está no canto.
  useLayoutEffect(() => {
    const bar = barRef.current;
    const mural = bar?.closest('.mural')?.getBoundingClientRect();
    if (!bar || !mural) return;
    bar.style.setProperty('--bar-shift', '0px');
    const box = bar.getBoundingClientRect();
    const shift = box.left < mural.left ? mural.left - box.left : box.right > mural.right ? mural.right - box.right : 0;
    bar.style.setProperty('--bar-shift', `${shift}px`);
  });

  // Clique fora do recado (o pointerdown chega antes do clique em outro recado ou em "+ Novo recado").
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const note = fieldRef.current?.closest('.note');
      if (note && !note.contains(event.target as Node)) finish.current('outside');
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);

  const keyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || (event.key === 'Enter' && (event.ctrlKey || event.metaKey))) {
      event.preventDefault();
      event.stopPropagation();
      onFinish('keyboard');
    }
  };

  return (
    <div className="note-editing" onKeyDown={keyDown}>
      <textarea
        ref={fieldRef}
        className="note-text"
        aria-label="Texto do recado"
        placeholder="Escreva o recado…"
        maxLength={MAX_NOTE_TEXT_LENGTH}
        value={text}
        onChange={(event) => onText(event.target.value.slice(0, MAX_NOTE_TEXT_LENGTH))}
      />
      <div ref={barRef} role="toolbar" aria-label="Edição do recado" className="note-bar">
        <ColorSwatches color={color} onChange={onColor} aria-label="Cor do recado" />
        <span className="note-bar-sep" aria-hidden="true" />
        <Button variant="ghost" className="note-bar-button note-danger" onClick={onDelete}>Excluir</Button>
        <Button variant="ghost" className="note-bar-button" onClick={() => onFinish('keyboard')}>Pronto</Button>
      </div>
    </div>
  );
}
