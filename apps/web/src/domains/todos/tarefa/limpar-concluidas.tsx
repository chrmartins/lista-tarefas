'use client';

import { useRef, useState } from 'react';
import type { Todo } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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

/** Botão "Limpar concluídas" na linha de "Minha lista" e a confirmação num AlertDialog: foco em Cancelar, Esc cancela. */
export function LimparConcluidas({ todos, clear, onCleared }: Props) {
  const leitura = useModoLeitura();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sendingRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const clearedRef = useRef(false);
  const count = todos.length;

  if (count === 0) return null;

  function cancel() {
    if (sendingRef.current) return;
    setOpen(false);
    setError(null);
  }

  async function confirm() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    clearedRef.current = false;
    setSending(true);
    setError(null);
    let message: string | null = null;
    const removed = await clear(todos.map((todo) => todo.id), (text) => { message = text; });
    sendingRef.current = false;
    setSending(false);
    if (removed) {
      clearedRef.current = true;
      setOpen(false);
      onCleared(removed.length);
    } else if (message) {
      setError(message);
    }
  }

  return (
    <>
      <Button variant="ghost" ref={buttonRef} className="clear-completed" disabled={leitura} aria-expanded={open} onClick={() => setOpen(true)}>
        Limpar concluídas
      </Button>
      <AlertDialog open={open && !leitura} onOpenChange={(next) => { if (!next) cancel(); }}>
        {/* Depois de limpar, quem chama leva o foco ao campo de nova tarefa; cancelar o devolve ao botão. */}
        <AlertDialogContent aria-modal="true" initialFocus={cancelRef} finalFocus={() => (clearedRef.current ? false : buttonRef.current)}>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar {formatCount(count)} {count === 1 ? 'tarefa concluída' : 'tarefas concluídas'}?</AlertDialogTitle>
          </AlertDialogHeader>
          {error && <Alert role="alert" className="todo-edit-error">{error}</Alert>}
          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelRef} disabled={sending}>Cancelar</AlertDialogCancel>
            <Button variant="destructive" disabled={sending} onClick={() => void confirm()}>{sending ? 'Limpando…' : 'Limpar'}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
