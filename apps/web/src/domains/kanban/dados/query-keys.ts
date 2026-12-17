import type { QueryClient } from '@tanstack/react-query';

/** O quadro de um projeto: uma consulta por projeto, para trocar de projeto nunca mostrar os cartões do outro. */
export const boardKey = (boardId: number) => ['kanban', 'board', boardId] as const;
/** A lista de projetos da barra lateral (nome e contagem de cartões). */
export const PROJECTS_KEY = ['kanban', 'projects'] as const;

/** Depois de escrever cartão ou raia: a contagem do projeto na lista vem de novo do servidor. */
export function refreshProjects(client: QueryClient): void {
  void client.invalidateQueries({ queryKey: PROJECTS_KEY });
}
