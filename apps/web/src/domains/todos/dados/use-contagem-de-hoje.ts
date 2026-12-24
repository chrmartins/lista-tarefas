import { useQuery } from '@tanstack/react-query';
import { useTodoFilter } from '../estado/filter-store';
import { fetchTodos } from './todos-api';

/** As escritas invalidam esta chave; sem ninguém olhando a contagem, invalidar não busca nada. */
export const CONTAGEM_KEY = ['todos-de-hoje'] as const;

/** Quantas tarefas o Dia de hoje mostra: as planejadas para hoje e as atrasadas pendentes. */
export function useContagemDeHoje(): number | undefined {
  const { today } = useTodoFilter();
  const query = useQuery({
    queryKey: [...CONTAGEM_KEY, today],
    enabled: Boolean(today),
    queryFn: async ({ signal }) => (await fetchTodos(signal))
      .filter((todo) => todo.plannedDate === today || (!todo.done && todo.plannedDate < today)).length,
    retry: false,
    staleTime: Infinity,
    refetchOnMount: false,
  });
  return query.data;
}
