import { useEffect, useState } from 'react';

/** Tempo do aviso na tela; hover ou foco dentro dele pausam, e ao sair ele recomeça inteiro. */
export const NOTICE_MS = 8000;
/** Teto desde a exclusão: o servidor só restaura por 60 s, e sobram 10 s para relógio e latência. */
export const UNDO_MAX_MS = 50_000;

/** A última exclusão: o recado (para o Desfazer) e, depois de um Desfazer que falhou, o motivo; `expired` tira o botão. */
export type UndoNotice = { id: number; error: string | null; expired: boolean; restoring: boolean };

/** O aviso "Recado excluído." e o relógio que o apaga: 8 s com pausa por hover/foco e teto de 50 s; uma exclusão nova o substitui. */
export function useUndoNotice() {
  const [notice, setNotice] = useState<UndoNotice | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const paused = hover || focus;

  useEffect(() => {
    if (!notice || paused) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, paused]);

  // Teto desde a exclusão, mesmo com hover/foco ou tentativas de desfazer que falharam.
  useEffect(() => {
    if (!startedAt) return;
    const timer = setTimeout(() => setNotice(null), UNDO_MAX_MS);
    return () => clearTimeout(timer);
  }, [startedAt]);

  useEffect(() => {
    if (notice) return;
    setHover(false);
    setFocus(false);
    setStartedAt(0);
  }, [notice]);

  return {
    notice,
    /** Uma exclusão nova: substitui o aviso anterior e recomeça os dois relógios. */
    show: (id: number) => {
      setNotice({ id, error: null, expired: false, restoring: false });
      setStartedAt((before) => before + 1);
    },
    update: (id: number, change: Partial<UndoNotice>) => setNotice((current) => (current?.id === id ? { ...current, ...change } : current)),
    dismiss: (id?: number) => setNotice((current) => (id === undefined || current?.id === id ? null : current)),
    setHover,
    setFocus,
  };
}
