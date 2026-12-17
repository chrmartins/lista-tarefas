'use client';

import { KanbanBoard } from '../quadro/kanban-board';
import { ProjetoNaoEncontrado } from './projeto-nao-encontrado';

/** O quadro do endereço `/kanban/<id>`. Id que não é inteiro positivo nem chega à API: vai direto a "Projeto não encontrado". */
export function QuadroDoProjeto({ id }: { id: string }) {
  const boardId = /^\d+$/.test(id) ? Number(id) : 0;
  return boardId > 0 ? <KanbanBoard key={boardId} boardId={boardId} /> : <ProjetoNaoEncontrado />;
}
