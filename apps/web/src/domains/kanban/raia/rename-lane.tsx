import { useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { MAX_LANE_NAME_LENGTH } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EMPTY_NAME_MESSAGE } from './new-lane-form';

/** O nome da raia como campo no próprio cabeçalho: Enter salva, Esc cancela; vazio mostra o erro e não envia. */
export function RenameLane({ name, onSave, onCancel }: { name: string; onSave: (name: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const errorId = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError(EMPTY_NAME_MESSAGE);
      return;
    }
    onSave(trimmed);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onCancel();
  }

  return (
    <form className="kanban-rename" onSubmit={submit} onKeyDown={onKeyDown} noValidate>
      <label htmlFor={inputId} className="sr-only">Nome da raia</label>
      <Input
        id={inputId}
        autoFocus
        autoComplete="off"
        maxLength={MAX_LANE_NAME_LENGTH}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <Alert id={errorId} role="alert" className="kanban-alert kanban-form-error">{error}</Alert>}
      <div className="kanban-form-actions">
        <Button className="add-button" type="submit">Salvar</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}
