import { useEffect } from 'react';

/** O título da página: recebe o foco depois de criar ou excluir projeto (o foco não pode ficar no vazio nem no que sumiu). */
const PAGE_TITLE = '.app-page-title';

let pending: number | null = null;

/** Pede o foco no título do quadro `boardId` (0: a página sem projeto) quando ele aparecer na tela. */
export function pedirFocoNoTitulo(boardId: number): void {
  pending = boardId;
}

/** O quadro `boardId` (ou a página vazia, com 0) cumpre o pedido de foco no título quando abre. */
export function useFocoNoTitulo(boardId: number): void {
  useEffect(() => {
    if (pending !== boardId) return;
    pending = null;
    document.querySelector<HTMLElement>(PAGE_TITLE)?.focus();
  }, [boardId]);
}
