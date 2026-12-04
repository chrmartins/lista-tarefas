'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { SaveResult } from './todo-details';

type Props = {
  /** Exclui a tarefa; em sucesso quem chama desmonta a confirmação. */
  onConfirm: () => Promise<SaveResult>;
  /** Fecha sem excluir; quem chama devolve o foco ao botão que abriu. */
  onCancel: () => void;
  className?: string;
};

/** Confirmação inline "Excluir esta tarefa?", no padrão do aviso de descarte: foco em Cancelar, Esc cancela. */
export function DeleteConfirm({ onConfirm, onCancel, className = '' }: Props) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deletingRef = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const uid = useId();

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  function cancel() {
    if (deletingRef.current) return;
    onCancel();
  }

  async function confirm() {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setError(null);
    const result = await onConfirm();
    deletingRef.current = false;
    setDeleting(false);
    if (!result.ok) setError(result.message);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.stopPropagation();
    cancel();
  }

  return (
    <div role="alertdialog" aria-labelledby={`${uid}-delete`} className={`todo-discard todo-delete-confirm ${className}`.trim()} onKeyDown={onKeyDown}>
      <p id={`${uid}-delete`}>Excluir esta tarefa?</p>
      {error && <p role="alert" className="todo-edit-error">{error}</p>}
      <div className="todo-edit-actions">
        <button type="button" className="todo-confirm-delete" disabled={deleting} onClick={() => void confirm()}>Excluir</button>
        <button type="button" ref={cancelRef} disabled={deleting} onClick={cancel}>Cancelar</button>
      </div>
    </div>
  );
}
