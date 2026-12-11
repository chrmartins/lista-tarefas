import { useEffect, useRef, useState } from 'react';
import type { Todo } from '@lista-tarefas/contracts';

type PendingFocus = { id: number; target: 'panel' | 'button' | 'checkbox' };

/**
 * Qual tarefa tem os detalhes abertos, a confirmação de exclusão da lixeira, o pedido de sair com
 * edição suja e o foco pendente (aplicado depois que a lista renderiza); guarda também os elementos
 * por id que recebem esse foco.
 */
export function useDetailsState(todos: Todo[], newTodoInputId: string) {
  const [openId, setOpenId] = useState<number | null>(null);
  // Confirmação de exclusão aberta pela lixeira da linha (CA-11).
  const [rowDeleteId, setRowDeleteId] = useState<number | null>(null);
  // Pedido de sair do painel aberto com edição suja: `to` é a tarefa a abrir (null = só fechar).
  const [leave, setLeave] = useState<{ from: number; to: number | null } | null>(null);
  const editDirty = useRef(false);
  const pendingFocus = useRef<PendingFocus | null>(null);
  const checkboxRefs = useRef(new Map<number, HTMLInputElement>());
  const panelRefs = useRef(new Map<number, HTMLElement>());
  const buttonRefs = useRef(new Map<number, HTMLButtonElement>());
  const deleteRefs = useRef(new Map<number, HTMLButtonElement>());

  useEffect(() => {
    const pending = pendingFocus.current;
    if (pending?.target === 'checkbox' && !checkboxRefs.current.has(pending.id) && todos.some((todo) => todo.id === pending.id)) {
      // A tarefa voltou, mas o filtro a esconde: o foco vai ao campo de nova tarefa.
      pendingFocus.current = null;
      document.getElementById(newTodoInputId)?.focus();
      return;
    }
    const element = pending && (pending.target === 'panel' ? panelRefs : pending.target === 'checkbox' ? checkboxRefs : buttonRefs).current.get(pending.id);
    if (!element) return;
    pendingFocus.current = null;
    element.focus();
  });

  function applyToggle(id: number) {
    if (openId === id) {
      setOpenId(null);
      pendingFocus.current = { id, target: 'button' };
    } else {
      setOpenId(id);
      pendingFocus.current = { id, target: 'panel' };
    }
  }

  function toggleDetails(id: number) {
    if (openId !== null && editDirty.current) {
      setLeave({ from: openId, to: openId === id ? null : id });
      return;
    }
    applyToggle(id);
  }

  function discardLeave() {
    if (!leave) return;
    const { to, from } = leave;
    setLeave(null);
    editDirty.current = false;
    applyToggle(to ?? from);
  }

  /** Fecha painel, confirmação e aviso de descarte (a tarefa saiu do dia ou foi excluída). */
  function closeDetails() {
    setOpenId(null);
    setRowDeleteId(null);
    setLeave(null);
    editDirty.current = false;
  }

  return {
    openId, setOpenId, rowDeleteId, setRowDeleteId, leave, setLeave, editDirty, pendingFocus,
    checkboxRefs, panelRefs, buttonRefs, deleteRefs, toggleDetails, discardLeave, closeDetails,
  };
}
