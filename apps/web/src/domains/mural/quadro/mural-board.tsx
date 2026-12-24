'use client';

import { useId, useRef, type CSSProperties } from 'react';
import type { Note } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useModoLeitura } from '@/domains/conta';
import { DESKTOP_POINTER_QUERY, TOUCH_GRID_QUERY, useMediaQuery } from '@/lib/use-media-query';
import { LOAD_ERROR } from '../dados/mural-api';
import { useMural } from '../dados/use-mural';
import { alturaDoMural, xExibido } from '../lib/geometria';
import { byPosition, lugarNaGrade } from '../lib/ordem';
import { MuralNotice } from '../aviso/mural-notice';
import { NoteCard } from '../recado/note-card';
import { MuralHeader } from './mural-header';
import { useLarguraEmRem } from './use-largura-em-rem';
import { useMuralFlow } from './use-mural-flow';

/** O mural: carregando, erro com nova tentativa, vazio, ou o painel com os recados soltos. */
export function MuralBoard() {
  const { notes, status, reload } = useMural();

  if (status === 'loading') {
    return (
      <>
        <MuralHeader />
        <p role="status" className="sr-only">Carregando o mural…</p>
        <div className="mural" aria-hidden="true" />
      </>
    );
  }
  if (status === 'error' || !notes) {
    return (
      <>
        <MuralHeader />
        <Alert role="alert" className="load-error mural-error">
          <p>{LOAD_ERROR}</p>
          <Button variant="outline" onClick={reload}>Tentar de novo</Button>
        </Alert>
      </>
    );
  }
  return <Painel notes={notes} />;
}

/**
 * O painel carregado: nomeado pelo título, cresce até o recado mais baixo (também o que está sendo arrastado); recado
 * além da borda é só desenhado encostado. Com mouse e tela larga, os recados se arrastam e têm a alça de redimensionar.
 * No celular ou na tela de toque (`grid`), a grade de 2 colunas do `mural-celular.css`: os recados na ordem de
 * `position` (a do HTML, então o Tab segue a grade), sem arrasto nem alça, e a ordem muda pelo ⋯.
 */
function Painel({ notes }: { notes: Note[] }) {
  const leitura = useModoLeitura();
  const titleId = useId();
  const helpId = useId();
  const ref = useRef<HTMLElement>(null);
  const largura = useLarguraEmRem(ref);
  const grid = useMediaQuery(TOUCH_GRID_QUERY);
  const free = useMediaQuery(DESKTOP_POINTER_QUERY) && !grid;
  const flow = useMuralFlow(notes, largura);
  const { edit, live } = flow;
  const shown = grid ? [...flow.shown].sort(byPosition) : flow.shown;
  const altura = { '--mural-h': `${alturaDoMural(shown)}rem` } as CSSProperties;
  const zTop = notes.reduce((top, note) => Math.max(top, note.z), 0);

  return (
    <>
      <MuralHeader titleId={titleId}>
        <Button ref={flow.newButton} variant="ghost" className="mural-new-note" disabled={leitura} onClick={() => flow.newNote(grid)}>
          <span aria-hidden="true">+</span> Novo recado
        </Button>
      </MuralHeader>
      {flow.error && <Alert role="alert" className="update-error">{flow.error}</Alert>}
      <p role="status" className="sr-only">{flow.announcement}</p>
      <p id={helpId} className="sr-only">Setas mudam o tamanho em 1 rem; com Shift, em 4.</p>
      <section ref={ref} className="mural" aria-labelledby={titleId} style={altura}>
        {notes.length === 0 && (
          <div className="mural-empty">
            <p className="mural-empty-title">Nenhum recado ainda</p>
            <p>Use “Novo recado” para colar o primeiro.</p>
          </div>
        )}
        {shown.map((note) => (
          <NoteCard
            key={flow.keyOf(note.id)}
            note={note}
            noteKey={flow.keyOf(note.id)}
            x={xExibido(note.x, note.width, largura)}
            zTop={zTop}
            editing={edit?.id === note.id ? {
              text: edit.text,
              onText: (text) => flow.setEdit({ id: note.id, text }),
              onFinish: flow.finish,
            } : null}
            gestures={{
              free,
              helpId,
              gesture: live?.id === note.id ? live.kind : null,
              onDragTo: (x, y) => flow.dragTo(note.id, x, y),
              onDrop: (x, y) => flow.dropAt(note.id, x, y),
              onResizeTo: (size) => flow.resizeTo(note.id, size),
              onResizeDrop: (size) => flow.dropSize(note.id, size),
              onCancel: flow.cancelGesture,
              onStep: (dw, dh, larguraDoMural) => flow.stepSize(note.id, dw, dh, larguraDoMural),
              onPreset: (preset, larguraDoMural) => flow.preset(note.id, preset, larguraDoMural),
              onFront: () => flow.front(note.id),
            }}
            order={grid ? { ...lugarNaGrade(notes, note.id), onMove: (where, index) => flow.moveTo(note.id, where, index) } : null}
            onEdit={() => flow.startEdit(note)}
            onColor={(color) => flow.changeColor(note.id, color)}
            onDelete={() => flow.remove(note.id)}
          />
        ))}
      </section>
      <MuralNotice notice={flow.undo.notice} onHover={flow.undo.setHover} onFocus={flow.undo.setFocus} onUndo={(id) => void flow.restore(id)} />
    </>
  );
}
