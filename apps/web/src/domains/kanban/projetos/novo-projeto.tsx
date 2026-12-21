import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { MAX_PROJECT_NAME_LENGTH } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useModoLeitura } from '@/domains/conta';
import type { ProjectResult } from './use-project-actions';

export const EMPTY_PROJECT_NAME_MESSAGE = 'Dê um nome ao projeto';

/**
 * "+ Novo projeto" no fim da lista: o botão vira o campo "Nome do projeto" (Enter cria, Esc cancela e devolve o foco ao botão).
 * Quem abre e fecha é a lista (`open`), porque o estado vazio também abre. O texto e o erro ficam aqui, para sobreviver a uma
 * falha do servidor: o campo continua aberto com o que a pessoa digitou.
 */
export function NovoProjeto({ open, onOpenChange, onCreate }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string) => Promise<ProjectResult>;
}) {
  const leitura = useModoLeitura();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const refocusButton = useRef(false);
  const inputId = useId();
  const errorId = useId();

  // Abrir leva o foco ao campo; cancelar devolve ao botão. Criar não devolve: o foco vai ao título do projeto novo.
  useEffect(() => {
    if (open) input.current?.focus();
    else if (refocusButton.current) button.current?.focus();
    refocusButton.current = false;
  }, [open]);

  function cancel() {
    refocusButton.current = true;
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
      if (result.ok) {
        onOpenChange(false);
        setName('');
      } else {
        setError(result.message);
      }
    } finally {
      busy.current = false;
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    cancel();
  }

  if (!open) {
    return <Button ref={button} variant="ghost" className="project-new" disabled={leitura} onClick={() => onOpenChange(true)}>+ Novo projeto</Button>;
  }
  return (
    <form className="project-new-form" onSubmit={(event) => void submit(event)} onKeyDown={onKeyDown} noValidate>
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
      {error && <Alert as="p" id={errorId} role="alert" className="kanban-alert kanban-form-error">{error}</Alert>}
    </form>
  );
}
