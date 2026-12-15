import { useQuery } from '@tanstack/react-query';
import { fetchNotes } from './mural-api';

export const NOTES_KEY = ['mural', 'notes'] as const;

/** Os recados do mural (uma consulta só, sem nova busca sozinha) e o estado da carga. */
export function useMural() {
  const query = useQuery({
    queryKey: NOTES_KEY,
    queryFn: ({ signal }) => fetchNotes(signal),
    staleTime: Infinity,
  });
  return {
    notes: query.data,
    status: query.isError ? 'error' as const : query.isSuccess ? 'ready' as const : 'loading' as const,
    reload: () => void query.refetch(),
  };
}
