import { useEffect, useRef, useState } from 'react';
import type { Note, NoteColor } from '@lista-tarefas/contracts';
import { useUndoNotice } from '../aviso/use-undo-notice';
import { useNoteActions, type NoteResult } from '../dados/use-note-actions';
import { useNoteGestures } from './use-note-gestures';
import type { FinishHow } from '../recado/note-editor';

type FocusTarget = { key: number; part: 'text' | 'menu' };
export type MoveWhere = 'first' | 'up' | 'down';

const MOVED: Record<MoveWhere, string> = { first: 'Recado movido para o início', up: 'Recado movido para cima', down: 'Recado movido para baixo' };

/**
 * O fluxo do mural: qual recado está em edição (e o texto digitado), o rascunho de "+ Novo recado", o aviso de exclusão
 * com Desfazer, o alerta de falha acima do painel, o anúncio para leitor de tela, para onde o foco vai depois de cada ação
 * e os gestos de posição, tamanho e camada (`use-note-gestures.ts`).
 */
export function useMuralFlow(notes: Note[], largura: number | null) {
  const actions = useNoteActions();
  const undo = useUndoNotice();
  const [edit, setEdit] = useState<{ id: number; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);
  const newButton = useRef<HTMLButtonElement>(null);

  // O foco vai ao texto ou ao ⋯ do recado assim que ele estiver na tela (o recado restaurado chega depois da resposta).
  useEffect(() => {
    if (!focusTarget) return;
    const note = document.querySelector(`[data-note-key="${focusTarget.key}"]`);
    const target = note?.querySelector<HTMLElement>(focusTarget.part === 'text' ? '.note-body' : '.menu-button');
    if (!target) return;
    target.focus();
    setFocusTarget(null);
  }, [focusTarget, notes]);

  // O recado salvo em edição sumiu (a lista foi buscada de novo): a edição acaba. O rascunho chega ao cache um instante
  // depois de a edição abrir, então ele não entra nesta regra.
  useEffect(() => {
    if (edit && edit.id > 0 && !notes.some((note) => note.id === edit.id)) setEdit(null);
  }, [edit, notes]);

  const report = (result: NoteResult) => {
    if (!result.ok) setError(result.message);
  };

  // O mesmo anúncio duas vezes seguidas muda o texto (espaço no fim), para o leitor de tela falar de novo.
  const announce = (text: string) => setAnnouncement((current) => (current === text ? `${text}\u00a0` : text));

  function focusNewButton() {
    newButton.current?.focus();
  }

  /** Fecha a edição: texto aparado; vazio também vale (rascunho vira `POST` com texto vazio, recado salvo um `PATCH`). */
  function finish(how: FinishHow) {
    if (!edit) return;
    const note = notes.find((found) => found.id === edit.id);
    setEdit(null);
    if (!note) return;
    const text = edit.text.trim();
    if (how === 'keyboard') setFocusTarget({ key: actions.keyOf(note.id), part: 'text' });
    void (note.id < 0 ? actions.createNote(note.id, text) : actions.saveText(note.id, text)).then(report);
  }

  /** "+ Novo recado": no mural livre, no primeiro espaço livre; na grade (`atStart`), no início. */
  function newNote(atStart = false) {
    if (edit) finish('outside');
    setError(null);
    const id = actions.addDraft(largura, atStart);
    setEdit({ id, text: '' });
  }

  function startEdit(note: Note) {
    if (edit?.id === note.id) return;
    if (edit) finish('outside');
    setEdit({ id: note.id, text: note.text });
  }

  function changeColor(id: number, color: NoteColor) {
    setError(null);
    void actions.changeColor(id, color).then(report);
  }

  /** Exclui sem confirmação: some na hora, o aviso com Desfazer aparece e o foco vai para "+ Novo recado". */
  function remove(id: number, moveFocus = true) {
    if (edit?.id === id) setEdit(null);
    if (moveFocus) focusNewButton();
    if (id < 0) {
      actions.discardDraft(id);
      announce('Recado descartado.');
      return;
    }
    setError(null);
    undo.show(id);
    void actions.removeNote(id).then((result) => {
      if (result.ok) return;
      undo.dismiss(id);
      setError(result.message);
    });
  }

  /** Desfazer: o recado volta igual e o foco vai ao ⋯ dele; rede e 5xx mantêm o botão, 4xx o tira. */
  async function restore(id: number) {
    undo.update(id, { restoring: true, error: null });
    const result = await actions.restore(id);
    if (result.ok) {
      undo.dismiss(id);
      setFocusTarget({ key: actions.keyOf(id), part: 'menu' });
      return;
    }
    undo.update(id, { restoring: false, error: result.message, expired: result.expired });
  }

  /**
   * Mover na grade: a ordem muda na hora e o leitor de tela ouve para onde foi. O ⋯ já fechou com o foco nele, e o React
   * devolve o foco ao elemento depois de mudar o recado de lugar no HTML.
   */
  function moveTo(id: number, where: MoveWhere, index: number) {
    const target = where === 'first' ? 0 : where === 'up' ? index - 1 : index + 1;
    setError(null);
    announce(MOVED[where]);
    // O menu fecha num portal: o foco volta ao ⋯ depois de o recado mudar de lugar na grade.
    setFocusTarget({ key: actions.keyOf(id), part: 'menu' });
    void actions.moveNote(id, target).then((result) => {
      if (!result.ok) setError(result.message);
    });
  }

  const gestures = useNoteGestures(notes, largura, actions, { announce, report, clearError: () => setError(null) });

  return { ...gestures, edit, setEdit, error, announcement, newButton, keyOf: actions.keyOf, finish, newNote, startEdit, changeColor, moveTo, remove, restore, undo };
}
