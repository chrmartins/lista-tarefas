import type { Todo, TodoPriority, UpdateTodoInput } from '@lista-tarefas/contracts';

export const INVALID_DATE_MESSAGE = 'Informe uma data válida.';

export type Draft = { title: string; plannedDate: string; priority: TodoPriority; description: string };
export type SaveResult = { ok: true } | { ok: false; message: string };

export function draftOf(todo: Todo): Draft {
  return { title: todo.title, plannedDate: todo.plannedDate, priority: todo.priority, description: todo.description ?? '' };
}

/** Só os campos que mudaram em relação ao início da edição (título e descrição comparados aparados). */
export function changesOf(original: Draft, draft: Draft): Extract<UpdateTodoInput, { title?: string }> {
  const changes: Record<string, string> = {};
  if (draft.title.trim() !== original.title.trim()) changes.title = draft.title.trim();
  if (draft.plannedDate !== original.plannedDate) changes.plannedDate = draft.plannedDate;
  if (draft.priority !== original.priority) changes.priority = draft.priority;
  if (draft.description.trim() !== original.description.trim()) changes.description = draft.description.trim();
  return changes;
}
