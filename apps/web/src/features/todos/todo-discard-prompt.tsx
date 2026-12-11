import { Alert } from '../../components/ui/alert';
import { Button } from '../../components/ui/button';
import { useId, type RefObject } from 'react';

/** Aviso "Descartar alterações?" de quando se sai da tarefa com a edição suja. */
export function DiscardPrompt({ keepRef, onDiscard, onKeepEditing }: {
  keepRef: RefObject<HTMLButtonElement | null>;
  onDiscard: () => void;
  onKeepEditing: () => void;
}) {
  const uid = useId();
  return (
    <Alert role="alertdialog" aria-labelledby={`${uid}-discard`} className="todo-discard rounded-none">
      <p id={`${uid}-discard`}>Descartar alterações?</p>
      <div className="todo-edit-actions">
        <Button variant="ghost" onClick={onDiscard}>Descartar</Button>
        <Button variant="ghost" ref={keepRef} onClick={onKeepEditing}>Continuar editando</Button>
      </div>
    </Alert>
  );
}
