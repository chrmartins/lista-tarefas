import { useNoteResize, type ResizeHandlers } from './use-note-resize';

/** A alça no canto inferior direito do recado (mouse e tela larga): três riscas, `cursor: nwse-resize`, focável. */
export function NoteResize({ helpId, ...handlers }: ResizeHandlers & { helpId: string }) {
  const { onPointerDown, onKeyDown } = useNoteResize(handlers);
  return (
    <button
      type="button"
      className="note-resize"
      aria-label="Redimensionar recado"
      aria-describedby={helpId}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <svg viewBox="0 0 14 14" aria-hidden="true" focusable="false">
        <path d="M13 3L3 13M13 7.5L7.5 13M13 11.5L11.5 13" />
      </svg>
    </button>
  );
}
