import { useQuery } from '@tanstack/react-query';
import { buscarConta } from './conta-api';

export const CHAVE_DA_CONTA = ['conta', 'eu'] as const;

/** Quem está no app e em que situação. Fica indefinida enquanto `eu` não responde ou se falhar. */
export function useConta() {
  const { data: conta } = useQuery({
    queryKey: CHAVE_DA_CONTA,
    queryFn: ({ signal }) => buscarConta(signal),
    staleTime: Infinity,
  });
  return conta;
}
