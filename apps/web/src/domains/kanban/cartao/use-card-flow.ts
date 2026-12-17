import { useEffect, useRef, useState } from 'react';
import type { KanbanBoard, KanbanCard } from '@lista-tarefas/contracts';
import { useCardActions, type CardValues } from '../dados/use-card-actions';
import { useCardMove } from '../dados/use-card-move';
import type { MoveRequest } from './card-menu';

/** O botão "Novo cartão" da barra do quadro. */
const NEW_CARD_BUTTON = '[data-new-card]';

type Target = { kind: 'new' } | { kind: 'edit'; cardId: number };

/**
 * Qual diálogo de cartão está aberto, as ações dele e a mensagem de erro do quadro. O estado fica no quadro (não na raia):
 * a raia otimista é recriada ao confirmar e levaria o diálogo junto. O foco volta pelo `data-*` do botão de origem
 * (e não por uma referência ao elemento, que pode ter sido recriado); sem ele (cartão excluído), vai ao "Novo cartão" da barra.
 */
export function useCardFlow(boardId: number, board: KanbanBoard) {
  const actions = useCardActions(boardId);
  const { moveCard } = useCardMove(boardId);
  const [announcement, setAnnouncement] = useState('');
  const focusMenuOf = useRef<number | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [error, setError] = useState<string | null>(null);
  const returnTo = useRef<string[] | null>(null);

  useEffect(() => {
    if (target || !returnTo.current) return;
    const selectors = returnTo.current;
    returnTo.current = null;
    for (const selector of selectors) {
      const element = document.querySelector<HTMLElement>(selector);
      if (element) {
        element.focus();
        return;
      }
    }
  }, [target]);

  // Depois de mover (ou de o movimento voltar) o cartão pode ter sido recriado em outra raia: o foco vai ao ⋯ dele.
  useEffect(() => {
    if (focusMenuOf.current === null) return;
    const button = document.querySelector<HTMLElement>(`[data-card-menu="${focusMenuOf.current}"] .menu-button`);
    if (!button) return;
    focusMenuOf.current = null;
    button.focus();
  });

  const lanes = board.lanes;
  const edited: { card: KanbanCard } | undefined = target?.kind === 'edit'
    ? lanes.flatMap((lane) => lane.cards.map((card) => ({ card }))).find((found) => found.card.id === target.cardId)
    : undefined;
  const open = target?.kind === 'new' || edited ? target : null;

  /** Fecha o diálogo; o foco volta ao botão de origem, ou, se o cartão foi excluído, ao "Novo cartão" da barra. */
  function close(deleted = false) {
    if (!target) return;
    returnTo.current = target.kind === 'new' || deleted ? [NEW_CARD_BUTTON] : [`[data-card-id="${target.cardId}"]`, NEW_CARD_BUTTON];
    setTarget(null);
  }

  async function run(result: Promise<{ ok: true } | { ok: false; message: string }>) {
    const done = await result;
    if (!done.ok) setError(done.message);
  }

  async function move({ cardId, laneId, position, announcement: text }: MoveRequest) {
    setError(null);
    setAnnouncement('');
    focusMenuOf.current = cardId;
    const done = await moveCard(cardId, laneId, position);
    focusMenuOf.current = cardId;
    if (done.ok) setAnnouncement(text);
    else setError(done.message);
  }

  /** Soltar um cartão arrastado: o mesmo caminho do menu, sem mexer no foco (a pessoa usou o ponteiro). */
  async function drop(cardId: number, laneId: number, position: number) {
    setError(null);
    setAnnouncement('');
    const name = lanes.find((lane) => lane.id === laneId)?.name ?? '';
    const done = await moveCard(cardId, laneId, position);
    if (done.ok) setAnnouncement(`Cartão movido para ${name}, posição ${position + 1}`);
    else setError(done.message);
  }

  function save(values: CardValues, laneId?: number) {
    if (!open) return;
    setError(null);
    if (open.kind === 'new') {
      if (laneId === undefined) return;
      void run(actions.createCard(laneId, values));
    } else void run(actions.updateCard(open.cardId, values));
    close();
  }

  function remove() {
    if (open?.kind !== 'edit') return;
    setError(null);
    void run(actions.deleteCard(open.cardId));
    close(true);
  }

  return {
    open,
    editedCard: edited?.card,
    error,
    announcement,
    move: (request: MoveRequest) => void move(request),
    drop: (cardId: number, laneId: number, position: number) => void drop(cardId, laneId, position),
    openNew: () => { setError(null); setTarget({ kind: 'new' }); },
    openEdit: (cardId: number) => { setError(null); setTarget({ kind: 'edit', cardId }); },
    close: () => close(),
    save,
    remove,
  };
}
