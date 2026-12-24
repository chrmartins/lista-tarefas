import { useId, useRef, useState, type FormEvent } from 'react';
import { MAX_PROJECT_NAME_LENGTH } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { ProjectResult } from './use-project-actions';

export const EMPTY_PROJECT_NAME_MESSAGE = 'Dê um nome ao projeto';

/**
 * O diálogo "Novo projeto" (Enter cria, Esc cancela). Quem abre e fecha é o menu "Kanban" (`open`), porque o estado vazio
 * também abre. O texto e o erro sobrevivem a uma falha do servidor: o diálogo continua aberto com o que a pessoa digitou.
 */
export function NovoProjeto({ open, onOpenChange, onCreate, finalFocus }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string) => Promise<ProjectResult>;
  /** Para onde o foco vai ao fechar (ver `DialogContent`). */
  finalFocus: () => HTMLElement | boolean | null;
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();

  function close() {
    onOpenChange(false);
    setName('');
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError(EMPTY_PROJECT_NAME_MESSAGE);
      return;
    }
    busy.current = true;
    setError(null);
    try {
      const result = await onCreate(trimmed);
      if (result.ok) close();
      else setError(result.message);
    } finally {
      busy.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <DialogContent showCloseButton={false} initialFocus={input} finalFocus={finalFocus} onKeyDown={(event) => {
        // No Next a raiz do React é o `document`: a gaveta do celular só sabe que o Esc já foi usado pelo `preventDefault`.
        if (event.key === 'Escape') event.preventDefault();
      }}>
        <form className="project-new-form" onSubmit={(event) => void submit(event)} noValidate>
          <DialogHeader>
            <DialogTitle>Novo projeto</DialogTitle>
          </DialogHeader>
          <label htmlFor={inputId} className="sr-only">Nome do projeto</label>
          <Input
            ref={input}
            id={inputId}
            autoComplete="off"
            maxLength={MAX_PROJECT_NAME_LENGTH}
            placeholder="Nome do projeto"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          {error && <Alert id={errorId} role="alert" className="kanban-alert kanban-form-error">{error}</Alert>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>Cancelar</Button>
            <Button type="submit" className="add-button">Criar projeto</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
