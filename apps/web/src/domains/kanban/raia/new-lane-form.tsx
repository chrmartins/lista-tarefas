import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { MAX_LANE_NAME_LENGTH } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { CreateLaneResult } from '../dados/use-board';

export const EMPTY_NAME_MESSAGE = 'Informe um nome de 1 a 50 caracteres.';

/**
 * O campo de "Nova raia", logo abaixo da barra do quadro (Enter cria, Esc cancela). Quem abre e fecha é o quadro
 * (`open`), que também devolve o foco ao botão da barra; o nome e o erro ficam aqui para sobreviver a um erro do servidor.
 */
export function NewLaneForm({ open, onOpenChange, onCreate }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string) => Promise<CreateLaneResult>;
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const inputId = useId();
  const errorId = useId();

  function cancel() {
    onOpenChange(false);
    setName('');
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError(EMPTY_NAME_MESSAGE);
      return;
    }
    busy.current = true;
    setError(null);
    onOpenChange(false);
    try {
      const result = await onCreate(trimmed);
      if (result.ok) {
        setName('');
      } else {
        setName(trimmed);
        setError(result.message);
        onOpenChange(true);
      }
    } finally {
      busy.current = false;
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') cancel();
  }

  return (
    <div className="kanban-new-lane">
      {open && (
        <form onSubmit={(event) => void submit(event)} onKeyDown={onKeyDown} noValidate>
          <label htmlFor={inputId} className="sr-only">Nome da nova raia</label>
          <Input
            id={inputId}
            autoFocus
            autoComplete="off"
            maxLength={MAX_LANE_NAME_LENGTH}
            placeholder="Nome da raia"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <div className="kanban-form-actions">
            <Button className="add-button" type="submit">Criar</Button>
            <Button type="button" variant="ghost" onClick={cancel}>Cancelar</Button>
          </div>
        </form>
      )}
      {error && <Alert id={errorId} role="alert" className="kanban-alert kanban-form-error">{error}</Alert>}
    </div>
  );
}
