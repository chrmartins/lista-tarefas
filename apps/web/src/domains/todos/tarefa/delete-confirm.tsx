'use client';

import { useRef, useState } from 'react';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { SaveResult } from './todo-draft';

type Props = {
  /** Exclui a tarefa; em sucesso quem chama desmonta a confirmação. */
  onConfirm: () => Promise<SaveResult>;
  /** Fecha sem excluir; o foco volta ao botão que abriu. */
  onCancel: () => void;
};

/** Confirmação "Excluir esta tarefa?" num AlertDialog: foco em Cancelar, Esc cancela. */
export function DeleteConfirm({ onConfirm, onCancel }: Props) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deletingRef = useRef(false);
  const deletedRef = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  async function confirm() {
    if (deletingRef.current) return;
    deletingRef.current = true;
    deletedRef.current = true;
    setDeleting(true);
    setError(null);
    const result = await onConfirm();
    deletingRef.current = false;
    setDeleting(false);
    if (!result.ok) {
      deletedRef.current = false;
      setError(result.message);
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => { if (!open && !deletingRef.current) onCancel(); }}>
      {/* Excluída a tarefa, quem chama decide o foco. */}
      <AlertDialogContent aria-modal="true" initialFocus={cancelRef} finalFocus={() => !deletedRef.current}
        onKeyDown={(event) => { if (event.key === 'Escape') event.stopPropagation(); }}>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir esta tarefa?</AlertDialogTitle>
        </AlertDialogHeader>
        {error && <Alert role="alert" className="todo-edit-error">{error}</Alert>}
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancelRef} disabled={deleting}>Cancelar</AlertDialogCancel>
          <Button variant="destructive" disabled={deleting} onClick={() => void confirm()}>Excluir</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
