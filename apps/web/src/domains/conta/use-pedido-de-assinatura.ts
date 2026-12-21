import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { navegar } from '@/lib/navegar';
import { CHAVE_DA_CONTA } from './use-conta';
import { ContaError, pedirCheckout, pedirPortal } from './conta-api';

type Pedido = { pedindo: boolean; erro: string | null };

const CHAVE = ['assinatura', 'pedido'] as const;
const LIVRE: Pedido = { pedindo: false, erro: null };

/**
 * O pedido de checkout ou de portal, um só por vez em toda a tela: o botão do menu e o do aviso
 * dividem o mesmo estado, que mora no cache (síncrono, então o segundo clique já vê a trava).
 * Deu certo: a página vai à Stripe e a trava fica. Deu errado: a mensagem aparece e o botão volta.
 */
export function usePedidoDeAssinatura() {
  const client = useQueryClient();
  const { data } = useQuery<Pedido>({ queryKey: CHAVE, queryFn: () => LIVRE, enabled: false, initialData: LIVRE, staleTime: Infinity });
  const mudar = (pedido: Pedido) => client.setQueryData(CHAVE, pedido);

  // "Voltar" da Stripe pode trazer da memória a página ainda travada.
  useEffect(() => {
    const aoVoltar = (event: PageTransitionEvent) => {
      if (event.persisted) client.setQueryData(CHAVE, LIVRE);
    };
    window.addEventListener('pageshow', aoVoltar);
    return () => window.removeEventListener('pageshow', aoVoltar);
  }, [client]);

  async function pedir(pedirPagina: () => Promise<string>) {
    if (client.getQueryData<Pedido>(CHAVE)?.pedindo) return;
    mudar({ pedindo: true, erro: null });
    try {
      navegar(await pedirPagina());
    } catch (error) {
      if (!(error instanceof ContaError)) {
        mudar(LIVRE);
        throw error;
      }
      mudar({ pedindo: false, erro: error.message });
      // 409: a situação mudou por outro caminho (outra aba, o webhook): lê de novo para o menu acompanhar.
      if (error.status === 409) void client.invalidateQueries({ queryKey: CHAVE_DA_CONTA });
    }
  }

  return {
    ...data,
    assinar: () => void pedir(pedirCheckout),
    gerenciar: () => void pedir(pedirPortal),
  };
}
