'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { Todo } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useModoLeitura } from '@/domains/conta';
import { formatCount } from '../lib/todo-utils';

type Props = {
  /** As concluídas à vista (já filtradas); sem nenhuma, nada é desenhado. */
  todos: Todo[];
  /** Manda os ids ao servidor; devolve as apagadas ou `null` (a mensagem da falha vai para `onError`). */
  clear: (ids: number[], onError: (message: string) => void) => Promise<Todo[] | null>;
  /** Depois de limpar: quem chama avisa e devolve o foco ao campo de nova tarefa. */
  onCleared: (count: number) => void;
};

/** Botão "Limpar concluídas" na linha de "Minha lista" e a confirmação inline: foco em Cancelar, Esc cancela. */
export function LimparConcluidas({ todos, clear, onCleared }: Props) {
  const leitura = useModoLeitura();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sendingRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const uid = useId();
  const count = todos.length;

  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);

  if (count === 0) return null;

  function cancel() {
    if (sendingRef.current) return;
    setOpen(false);
    setError(null);
    buttonRef.current?.focus();
  }

  async function confirm() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setError(null);
    let message: string | null = null;
    const removed = await clear(todos.map((todo) => todo.id), (text) => { message = text; });
    sendingRef.current = false;
    setSending(false);
    if (removed) {
      setOpen(false);
      onCleared(removed.length);
    } else if (message) {
      setError(message);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.stopPropagation();
    cancel();
  }

  return (
    <>
      <Button variant="ghost" ref={buttonRef} className="clear-completed" disabled={leitura} aria-expanded={open} onClick={() => setOpen(true)}>
        Limpar concluídas
      </Button>
      {open && !leitura && (
        <Alert role="alertdialog" aria-labelledby={`${uid}-clear`} className="todo-discard clear-completed-confirm rounded-none" onKeyDown={onKeyDown}>
          <p id={`${uid}-clear`}>Limpar {formatCount(count)} {count === 1 ? 'tarefa concluída' : 'tarefas concluídas'}?</p>
          {error && <Alert as="p" role="alert" className="todo-edit-error">{error}</Alert>}
          <div className="todo-edit-actions">
            <Button variant="destructive" className="todo-confirm-delete" disabled={sending} onClick={() => void confirm()}>{sending ? 'Limpando…' : 'Limpar'}</Button>
            <Button variant="ghost" ref={cancelRef} disabled={sending} onClick={cancel}>Cancelar</Button>
          </div>
        </Alert>
      )}
    </>
  );
}
