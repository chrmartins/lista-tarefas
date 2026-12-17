import { useEffect, useRef, useState } from 'react';
import type { KanbanBoard } from '@lista-tarefas/contracts';
import { useLaneActions, type LaneResult } from '../dados/use-lane-actions';

type Mode = { kind: 'rename' | 'delete'; laneId: number };

/** O título da página, que recebe o foco quando a raia some (o foco não pode ficar no vazio). */
const PAGE_TITLE = '.app-page-title';

/**
 * O que está aberto nas raias (o campo de renomear ou a confirmação de apagar: um só por vez, no quadro inteiro),
 * as ações e a mensagem de erro. O estado fica no quadro, não na raia, para uma confirmação aberta em outra raia
 * fechar a anterior. O foco volta ao ⋯ da raia (e depois de mover o acompanha, mesmo se o elemento for recriado);
 * depois de apagar vai ao título da página.
 */
export function useLaneFlow(boardId: number, board: KanbanBoard) {
  const actions = useLaneActions(boardId);
  const [mode, setMode] = useState<Mode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  // `final`: o pedido terminou (ou não há pedido): foca mesmo que o foco esteja em outro lugar.
  const menuFocus = useRef<{ laneId: number; final: boolean } | null>(null);
  const titleFocus = useRef(false);

  useEffect(() => {
    if (titleFocus.current) {
      titleFocus.current = false;
      document.querySelector<HTMLElement>(PAGE_TITLE)?.focus();
      return;
    }
    const wanted = menuFocus.current;
    if (!wanted) return;
    const button = document.querySelector<HTMLElement>(`[data-lane-menu="${wanted.laneId}"] .menu-button`);
    if (!button) return;
    if (wanted.final || document.activeElement === document.body || !document.activeElement) {
      if (wanted.final) menuFocus.current = null;
      button.focus();
    }
  });

  const lanes = board.lanes;
  // Uma raia que já não existe (apagada por outra aba, voltou do erro) leva a confirmação junto.
  const current = mode && lanes.some((lane) => lane.id === mode.laneId) ? mode : null;

  function start(kind: Mode['kind'], laneId: number) {
    setError(null);
    setAnnouncement('');
    setMode({ kind, laneId });
  }

  function close(laneId: number) {
    menuFocus.current = { laneId, final: true };
    setMode(null);
  }

  async function run(result: Promise<LaneResult>) {
    const done = await result;
    if (!done.ok) setError(done.message);
    return done;
  }

  async function move(laneId: number, direction: 'left' | 'right') {
    const index = lanes.findIndex((lane) => lane.id === laneId);
    const position = direction === 'left' ? index - 1 : index + 1;
    if (index < 0 || position < 0 || position >= lanes.length) return;
    setError(null);
    setAnnouncement('');
    setMode(null);
    menuFocus.current = { laneId, final: false };
    const done = await run(actions.moveLane(laneId, position));
    menuFocus.current = { laneId, final: true };
    if (done.ok) setAnnouncement(`Raia movida para a ${direction === 'left' ? 'esquerda' : 'direita'}`);
  }

  return {
    mode: current,
    error,
    announcement,
    startRename: (laneId: number) => start('rename', laneId),
    startDelete: (laneId: number) => start('delete', laneId),
    cancel: (laneId: number) => close(laneId),
    rename: (laneId: number, name: string) => {
      close(laneId);
      void run(actions.renameLane(laneId, name));
    },
    confirmDelete: (laneId: number, moveCardsTo?: number) => {
      setMode(null);
      titleFocus.current = true;
      void run(actions.deleteLane(laneId, moveCardsTo));
    },
    move: (laneId: number, direction: 'left' | 'right') => void move(laneId, direction),
  };
}
