import { useQueryClient } from '@tanstack/react-query';
import type { KanbanProject } from '@lista-tarefas/contracts';
import { CREATE_PROJECT_ERROR, DELETE_PROJECT_ERROR, patchProject, postProject, RENAME_PROJECT_ERROR, RejectedError, removeProject } from '../dados/kanban-api';
import { PROJECTS_KEY } from '../dados/query-keys';

export type ProjectResult = { ok: true; project: KanbanProject } | { ok: false; message: string };

const messageOf = (error: unknown, fallback: string) => (error instanceof RejectedError ? error.message : fallback);

/**
 * Criar, renomear e excluir projeto sobre a lista do cache. Criar e renomear esperam o servidor (a navegação precisa do id e o
 * campo precisa mostrar a recusa); excluir é otimista: sai da lista na hora e volta ao mesmo lugar se o servidor recusar.
 */
export function useProjectActions() {
  const client = useQueryClient();
  const update = (change: (list: KanbanProject[]) => KanbanProject[]) =>
    client.setQueryData<KanbanProject[]>(PROJECTS_KEY, (list) => list && change(list));

  async function create(name: string): Promise<ProjectResult> {
    try {
      const project = await postProject(name);
      update((list) => [...list.filter((item) => item.id !== project.id), project]);
      void client.invalidateQueries({ queryKey: PROJECTS_KEY });
      return { ok: true, project };
    } catch (error) {
      return { ok: false, message: messageOf(error, CREATE_PROJECT_ERROR) };
    }
  }

  async function rename(id: number, name: string): Promise<ProjectResult> {
    try {
      const project = await patchProject(id, name);
      update((list) => list.map((item) => (item.id === id ? { ...item, name: project.name } : item)));
      return { ok: true, project };
    } catch (error) {
      return { ok: false, message: messageOf(error, RENAME_PROJECT_ERROR) };
    }
  }

  async function remove(id: number): Promise<{ ok: true } | { ok: false; message: string }> {
    await client.cancelQueries({ queryKey: PROJECTS_KEY });
    const before = client.getQueryData<KanbanProject[]>(PROJECTS_KEY) ?? [];
    const index = before.findIndex((item) => item.id === id);
    const removed = before[index];
    update((list) => list.filter((item) => item.id !== id));
    try {
      await removeProject(id);
      return { ok: true };
    } catch (error) {
      if (removed) {
        update((list) => (list.some((item) => item.id === id) ? list : [...list.slice(0, index), removed, ...list.slice(index)]));
      }
      return { ok: false, message: messageOf(error, DELETE_PROJECT_ERROR) };
    }
  }

  return { create, rename, remove };
}
