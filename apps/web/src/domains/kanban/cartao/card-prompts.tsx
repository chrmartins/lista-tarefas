import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

/** Esc cancela só o aviso: sem `preventDefault` o navegador fecharia o diálogo junto. */
function cancelOnEscape(event: KeyboardEvent<HTMLElement>, onCancel: () => void) {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  event.stopPropagation();
  onCancel();
}

/** "Descartar alterações?" (mesmo texto e botões da agenda); o foco começa em "Continuar editando". */
export function DiscardPrompt({ onDiscard, onKeepEditing }: { onDiscard: () => void; onKeepEditing: () => void }) {
  const id = useId();
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    keepRef.current?.focus();
  }, []);
  return (
    <Alert role="alertdialog" aria-labelledby={id} className="kanban-prompt rounded-none" onKeyDown={(event) => cancelOnEscape(event, onKeepEditing)}>
      <p id={id}>Descartar alterações?</p>
      <div className="kanban-dialog-actions">
        <Button variant="ghost" onClick={onDiscard}>Descartar</Button>
        <Button variant="ghost" ref={keepRef} onClick={onKeepEditing}>Continuar editando</Button>
      </div>
    </Alert>
  );
}

/** "Excluir este cartão?" dentro do diálogo: foco em Cancelar, Esc cancela só a confirmação. */
export function DeletePrompt({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const id = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);
  return (
    <Alert role="alertdialog" aria-labelledby={id} className="kanban-prompt rounded-none" onKeyDown={(event) => cancelOnEscape(event, onCancel)}>
      <p id={id}>Excluir este cartão?</p>
      <div className="kanban-dialog-actions">
        <Button variant="destructive" onClick={onConfirm}>Excluir</Button>
        <Button variant="ghost" ref={cancelRef} onClick={onCancel}>Cancelar</Button>
      </div>
    </Alert>
  );
}
