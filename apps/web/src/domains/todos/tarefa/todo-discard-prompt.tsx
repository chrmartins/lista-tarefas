import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { RefObject } from 'react';

/** Aviso "Descartar alterações?" de quando se sai da tarefa com a edição suja. Esc continua editando. */
export function DiscardPrompt({ keepRef, fieldRef, onDiscard, onKeepEditing }: {
  keepRef: RefObject<HTMLButtonElement | null>;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  onDiscard: () => void;
  onKeepEditing: () => void;
}) {
  return (
    <AlertDialog open onOpenChange={(open) => { if (!open) onKeepEditing(); }}>
      <AlertDialogContent aria-modal="true" initialFocus={keepRef} finalFocus={() => fieldRef.current ?? false}
        onKeyDown={(event) => { if (event.key === 'Escape') event.stopPropagation(); }}>
        <AlertDialogHeader>
          <AlertDialogTitle>Descartar alterações?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onDiscard}>Descartar</Button>
          <AlertDialogCancel ref={keepRef}>Continuar editando</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
