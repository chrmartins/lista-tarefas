import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { MAX_PROJECT_NAME_LENGTH } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EMPTY_PROJECT_NAME_MESSAGE } from './novo-projeto';
import type { ProjectResult } from './use-project-actions';

/**
 * O nome do projeto como campo no próprio cabeçalho (como o da raia): Enter ou "Salvar" envia, Esc ou "Cancelar" fecha sem
 * mudar nada. Vazio e nome repetido mostram o erro e o campo continua aberto, com o foco nele.
 */
export function RenomearProjeto({ name, onSave, onCancel }: { name: string; onSave: (name: string) => Promise<ProjectResult>; onCancel: () => void }) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    const trimmed = value.trim();
    if (!trimmed) {
      setError(EMPTY_PROJECT_NAME_MESSAGE);
      return;
    }
    busy.current = true;
    setError(null);
    try {
      const result = await onSave(trimmed);
      if (!result.ok) {
        setError(result.message);
        input.current?.focus();
      }
    } finally {
      busy.current = false;
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onCancel();
  }

  return (
    <form className="kanban-rename" onSubmit={(event) => void submit(event)} onKeyDown={onKeyDown} noValidate>
      <label htmlFor={inputId} className="sr-only">Nome do projeto</label>
      <Input
        ref={input}
        id={inputId}
        autoFocus
        autoComplete="off"
        maxLength={MAX_PROJECT_NAME_LENGTH}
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
