import { useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/**
 * Modal "Excluir o projeto “X”?" (`alertdialog` sobre o `<dialog>` nativo: o resto da página fica inerte), foco em "Cancelar";
 * Esc, "Cancelar" e clique no fundo cancelam. A exclusão é definitiva: o texto diz quantas raias e cartões somem junto e que
 * não há como desfazer.
 */
export function ExcluirProjeto({ name, laneCount, cardCount, onConfirm, onCancel }: {
  name: string;
  laneCount: number;
  cardCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <Dialog role="alertdialog" labelledBy={titleId} onRequestClose={onCancel} className="project-delete">
      <h2 id={titleId} className="project-delete-title">Excluir o projeto “{name}”?</h2>
      <p>Somem junto {plural(laneCount, 'raia', 'raias')} e {plural(cardCount, 'cartão', 'cartões')}. Isso não pode ser desfeito.</p>
      <div className="kanban-dialog-actions">
        <Button variant="destructive" onClick={onConfirm}>Excluir projeto</Button>
        <Button variant="ghost" ref={cancelRef} onClick={onCancel}>Cancelar</Button>
      </div>
    </Dialog>
  );
}
