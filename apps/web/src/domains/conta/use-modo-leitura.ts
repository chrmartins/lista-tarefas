import { useQuery } from '@tanstack/react-query';
import { buscarConta } from './conta-api';
import { CHAVE_DA_CONTA } from './use-conta';

/**
 * Verdadeiro quando a conta está em modo leitura (e não é isenta): quem escreve nas telas trava os controles.
 * Só lê o cache de `eu` (`enabled: false`): quem busca é o menu da conta. Enquanto `eu` não responde nada é
 * travado, porque a API barra a escrita de qualquer jeito.
 */
export function useModoLeitura(): boolean {
  const { data: conta } = useQuery({
    queryKey: CHAVE_DA_CONTA,
    queryFn: ({ signal }) => buscarConta(signal),
    enabled: false,
    staleTime: Infinity,
  });
  return Boolean(conta && !conta.isento && conta.situacao === 'leitura');
}
