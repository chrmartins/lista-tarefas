import { useEffect, useState } from 'react';

/** Tempo do aviso na tela; hover ou foco dentro dele pausam, e ao sair ele recomeça inteiro. */
export const NOTICE_MS = 8000;
/** Teto desde a exclusão: o servidor só restaura por 60 s, e sobram 10 s para relógio e latência. */
export const UNDO_MAX_MS = 50_000;

/** Aviso do painel: a última exclusão desfazível, a confirmação do desfazer ou um erro do servidor. */
export type Notice = { kind: 'deleted'; id: number; title: string } | { kind: 'restored' } | { kind: 'cleared'; count: number } | { kind: 'error'; text: string };

/** Aviso do painel e o relógio que o apaga: 8 s com pausa por hover/foco e teto de 50 s para desfazer. */
export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const paused = hover || focus;

  useEffect(() => {
    if (!notice || paused) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, paused]);

  // Teto desde a exclusão, mesmo com hover/foco ou tentativas de desfazer que falharam.
  const undoableNotice = notice?.kind === 'deleted' ? notice : null;
  useEffect(() => {
    if (!undoableNotice) return;
    const timer = setTimeout(() => setNotice(null), UNDO_MAX_MS);
    return () => clearTimeout(timer);
  }, [undoableNotice]);

  useEffect(() => {
    if (notice) return;
    setHover(false);
    setFocus(false);
    setRestoreError(null);
  }, [notice]);

  return { notice, setNotice, restoreError, setRestoreError, setHover, setFocus };
}
