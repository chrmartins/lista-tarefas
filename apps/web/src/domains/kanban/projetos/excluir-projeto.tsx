import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/**
 * Modal "Excluir o projeto “X”?" (`AlertDialog` do shadcn/ui: o resto da página fica inerte), foco em "Cancelar";
 * Esc e "Cancelar" cancelam. A exclusão é definitiva: o texto diz quantas raias e cartões somem junto e que
 * não há como desfazer.
 */
export function ExcluirProjeto({ name, laneCount, cardCount, onConfirm, onCancel }: {
  name: string;
  laneCount: number;
  cardCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <AlertDialog open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <AlertDialogContent aria-modal="true" className="project-delete" initialFocus={cancelRef}>
        <AlertDialogHeader>
          <AlertDialogTitle className="project-delete-title">Excluir o projeto “{name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            Somem junto {plural(laneCount, 'raia', 'raias')} e {plural(cardCount, 'cartão', 'cartões')}. Isso não pode ser desfeito.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="destructive" onClick={onConfirm}>Excluir projeto</Button>
          <Button variant="ghost" ref={cancelRef} onClick={onCancel}>Cancelar</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
