import { useRef, useState } from 'react';
import type { Note, NoteColor } from '@lista-tarefas/contracts';
import { useModoLeitura } from '@/domains/conta';
import { estiloDoRecado, type NotePreset } from '../lib/geometria';
import { larguraDoMuralEmRem } from '../lib/medidas';
import { NoteEditor, type FinishHow } from './note-editor';
import { NoteMenu, type NoteOrder } from './note-menu';
import { NoteReader } from './note-reader';
import { NoteResize } from './note-resize';
import { useNoteDrag } from './use-note-drag';

export type NoteEditing = { text: string; onText: (text: string) => void; onFinish: (how: FinishHow) => void };

/** Arrastar, redimensionar e camada (só com mouse e tela larga, `free`); `helpId` descreve as setas da alça. */
export type NoteGestures = {
  free: boolean;
  helpId: string;
  gesture: 'drag' | 'resize' | null;
  onDragTo: (x: number, y: number) => void;
  onDrop: (x: number, y: number) => void;
  onResizeTo: (size: { width: number; height: number }) => void;
  onResizeDrop: (size: { width: number; height: number }) => void;
  onCancel: () => void;
  onStep: (dw: number, dh: number, larguraDoMural: number | null) => void;
  onPreset: (preset: NotePreset, larguraDoMural: number | null) => void;
  onFront: () => void;
};

/**
 * O recado: papel na posição e no tamanho salvos (em rem), com a cor, a camada e a inclinação dele. O texto é o botão que
 * abre a edição (e, com mouse, por onde se arrasta); o ⋯ fica na faixa de cola e a alça no canto inferior direito. Em
 * edição, com o ⋯ aberto ou sendo arrastado ou redimensionado ele sobe por cima dos outros (`zTop`). O recado ainda sem
 * id do servidor (id negativo, em envio) não tem ⋯ nem alça, não abre a edição e não se arrasta.
 */
export function NoteCard({ note, noteKey, x, zTop, editing, gestures, order, onEdit, onColor, onDelete }: {
  note: Note;
  noteKey: number;
  x: number;
  zTop: number;
  editing: NoteEditing | null;
  gestures: NoteGestures;
  /** Na grade: o lugar do recado e o "Mover para o início", "Subir" e "Descer" do ⋯. */
  order: NoteOrder | null;
  onEdit: () => void;
  onColor: (color: NoteColor) => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  // Em modo leitura o recado só se lê: sem ⋯, sem alça, sem arrasto, e o clique abre o texto inteiro.
  const leitura = useModoLeitura();
  const [lendo, setLendo] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const textId = `note-text-${noteKey}`;
  const saved = note.id > 0;
  const { gesture } = gestures;
  const drag = useNoteDrag(saved && gestures.free && !leitura, {
    origin: () => ({ x, y: note.y, width: note.width }),
    onMove: gestures.onDragTo,
    onDrop: gestures.onDrop,
    onCancel: gestures.onCancel,
  });
  const style = { ...estiloDoRecado(note, x), ...(editing || menuOpen || gesture ? { zIndex: zTop + 1 } : {}) };
  const medir = () => larguraDoMuralEmRem(ref.current);
  return (
    <article
      ref={ref}
      className="note"
      data-color={note.color}
      data-note-key={noteKey}
      data-editing={editing ? '' : undefined}
      data-dragging={gesture === 'drag' ? '' : undefined}
      data-resizing={gesture === 'resize' ? '' : undefined}
      aria-labelledby={textId}
      style={style}
    >
      {editing ? (
        <>
          <span id={textId} className="sr-only">{note.text || (saved ? 'Recado vazio' : 'Recado novo')}</span>
          <NoteEditor text={editing.text} color={note.color} onText={editing.onText} onColor={onColor} onDelete={onDelete} onFinish={editing.onFinish} />
        </>
      ) : (
        <>
          <button
            type="button"
            id={textId}
            className="note-body"
            onPointerDown={drag.onPointerDown}
            onClick={(event) => {
              if (drag.swallowClick(event) || !saved) return;
              if (leitura) setLendo(true);
              else onEdit();
            }}
          >
            {note.text || <span className="sr-only">Recado vazio</span>}
          </button>
          {saved && !leitura && (
            <NoteMenu
              color={note.color}
              width={note.width}
              height={note.height}
              order={order}
              onFront={gestures.onFront}
              onPreset={(preset) => gestures.onPreset(preset, medir())}
              onColor={onColor}
              onDelete={onDelete}
              onOpenChange={setMenuOpen}
            />
          )}
          {saved && gestures.free && !leitura && (
            <NoteResize
              helpId={gestures.helpId}
              origin={() => ({ x, width: note.width, height: note.height })}
              onLive={gestures.onResizeTo}
              onDrop={gestures.onResizeDrop}
              onCancel={gestures.onCancel}
              onStep={gestures.onStep}
            />
          )}
        </>
      )}
      {lendo && <NoteReader text={note.text} onClose={() => setLendo(false)} />}
    </article>
  );
}
