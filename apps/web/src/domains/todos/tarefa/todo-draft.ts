import type { Todo, UpdateTodoInput } from '@lista-tarefas/contracts';

/** A edição no painel é só da descrição (pedido do dono): título, data e importância não aparecem lá. */
export type Draft = { description: string };
export type SaveResult = { ok: true } | { ok: false; message: string };

export function draftOf(todo: Todo): Draft {
  return { description: todo.description ?? '' };
}

/** A descrição, comparada aparada, se mudou desde o início da edição. */
export function changesOf(original: Draft, draft: Draft): Extract<UpdateTodoInput, { title?: string }> {
  return draft.description.trim() === original.description.trim() ? {} : { description: draft.description.trim() };
}
