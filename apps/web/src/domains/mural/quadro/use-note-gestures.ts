import { useEffect, useState } from 'react';
import type { Note } from '@lista-tarefas/contracts';
import type { Geometry, NoteResult, useNoteActions } from '../dados/use-note-actions';
import { applyPreset, clampSize, xExibido, type NotePreset } from '../lib/geometria';

/** O recado sendo arrastado ou redimensionado, desenhado fora do cache até soltar; `dropped` espera o cache alcançar. */
export type Live = { id: number; x: number; y: number; width: number; height: number; kind: 'drag' | 'resize'; dropped?: boolean };
type Size = { width: number; height: number };

const numero = (valor: number) => String(valor).replace('.', ',');

/**
 * Posição, tamanho e camada: o arrasto e a alça desenham o recado por fora do cache (`live`) e, ao soltar, a mudança vai
 * ao cache e ao servidor (`reshape`); as setas na alça, "Tamanho" e "Mover para frente" vão direto. Cada um anuncia o
 * resultado para leitor de tela; a falha vira o alerta acima do painel.
 */
export function useNoteGestures(
  notes: Note[],
  largura: number | null,
  actions: ReturnType<typeof useNoteActions>,
  { announce, report, clearError }: { announce: (text: string) => void; report: (result: NoteResult) => void; clearError: () => void },
) {
  const [live, setLive] = useState<Live | null>(null);

  // Soltou: o desenho por fora fica até o cache trazer a mudança (sem piscar a posição antiga) e então sai.
  useEffect(() => {
    setLive((current) => (current?.dropped ? null : current));
  }, [notes]);

  const shown = live ? notes.map((note) => (note.id === live.id ? { ...note, x: live.x, y: live.y, width: live.width, height: live.height } : note)) : notes;

  /** Onde o recado está desenhado (o `x` encostado na borda no mural estreito). */
  const drawn = (note: Note, larguraDoMural = largura) => ({ x: xExibido(note.x, note.width, larguraDoMural), y: note.y, width: note.width, height: note.height });

  function commit(id: number, action: string, change: Geometry, front = false) {
    clearError();
    void actions.reshape(id, action, change, front).then((result) => {
      setLive((current) => (current?.id === id && current.dropped ? null : current));
      report(result);
    });
  }

  function startLive(id: number, kind: Live['kind'], change: Partial<Live>) {
    const note = actions.current(id);
    if (note) setLive((current) => ({ ...(current?.id === id && current.kind === kind ? current : { id, kind, ...drawn(note) }), ...change, dropped: false }));
  }

  function drop(id: number, change: Partial<Live>, same: (from: ReturnType<typeof drawn>) => boolean, then: () => void) {
    const note = actions.current(id);
    if (!note || same(drawn(note))) {
      setLive(null);
      return;
    }
    setLive((current) => current && { ...current, ...change, dropped: true });
    then();
  }

  const dragTo = (id: number, x: number, y: number) => startLive(id, 'drag', { x, y });
  const dropAt = (id: number, x: number, y: number) =>
    drop(id, { x, y }, (from) => from.x === x && from.y === y, () => commit(id, 'mover o', { x, y }));

  const resizeTo = (id: number, size: Size) => startLive(id, 'resize', size);
  const dropSize = (id: number, size: Size) =>
    drop(id, size, (from) => from.width === size.width && from.height === size.height, () => {
      announce(`Recado com ${numero(size.width)} por ${numero(size.height)}`);
      commit(id, 'mudar o tamanho do', size);
    });

  const cancelGesture = () => setLive(null);

  /** Uma seta na alça: 1rem (ou 4) dentro dos limites; o anúncio sai mesmo no limite, o pedido só se mudou. */
  function stepSize(id: number, dw: number, dh: number, larguraDoMural: number | null) {
    const note = actions.current(id);
    if (!note) return;
    const from = drawn(note, larguraDoMural ?? largura);
    const size = clampSize(from.x, from.width + dw, from.height + dh, larguraDoMural ?? largura);
    announce(`Recado com ${numero(size.width)} por ${numero(size.height)}`);
    if (size.width !== from.width || size.height !== from.height) commit(id, 'mudar o tamanho do', size);
  }

  /** "Tamanho" no ⋯: o recado recua para a esquerda se passaria da borda direita. */
  function preset(id: number, choice: NotePreset, larguraDoMural: number | null) {
    const note = actions.current(id);
    if (!note) return;
    const from = drawn(note, larguraDoMural ?? largura);
    const next = applyPreset(from.x, choice, larguraDoMural ?? largura);
    announce(`Recado ${choice.name.toLowerCase()}, com ${numero(next.width)} por ${numero(next.height)}`);
    commit(id, 'mudar o tamanho do', { width: next.width, height: next.height, ...(next.x === from.x ? {} : { x: next.x }) });
  }

  function front(id: number) {
    announce('Recado trazido para a frente');
    commit(id, 'trazer para a frente o', {}, true);
  }

  return { live, shown, dragTo, dropAt, resizeTo, dropSize, cancelGesture, stepSize, preset, front };
}
