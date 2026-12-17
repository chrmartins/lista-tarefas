import { useQuery } from '@tanstack/react-query';
import { fetchProjects } from '../dados/kanban-api';
import { PROJECTS_KEY } from '../dados/query-keys';

/** A lista de projetos (uma consulta só, na ordem de criação do servidor), compartilhada pela barra lateral e pelo quadro. */
export function useProjects() {
  const query = useQuery({
    queryKey: PROJECTS_KEY,
    queryFn: ({ signal }) => fetchProjects(signal),
    staleTime: Infinity,
  });
  return {
    projects: query.data,
    status: query.isError ? 'error' as const : query.isSuccess ? 'ready' as const : 'loading' as const,
    reload: () => void query.refetch(),
  };
}
