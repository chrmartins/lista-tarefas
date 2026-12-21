import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { irParaEntrar } from '@/lib/api-fetch';
import { recarregar } from '@/lib/navegar';
import { ContaError, sair } from './conta-api';
import { CHAVE_DA_CONTA, useConta } from './use-conta';

/** Quem está no app e o "Sair". `conta` fica indefinida enquanto `eu` não responde ou se falhar. */
export function useSessao() {
  const conta = useConta();
  const client = useQueryClient();
  const pathname = usePathname();
  const ultimaPagina = useRef(pathname);
  const [saindo, setSaindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  // O estado só muda no próximo render: a trava vale já no segundo clique.
  const trava = useRef(false);

  // A situação muda por fora (o webhook da Stripe): a cada troca de página ela é lida de novo.
  useEffect(() => {
    if (ultimaPagina.current === pathname) return;
    ultimaPagina.current = pathname;
    void client.invalidateQueries({ queryKey: CHAVE_DA_CONTA });
  }, [client, pathname]);

  // "Voltar" pode trazer da memória uma página com os dados de quem já saiu.
  useEffect(() => {
    const aoVoltar = (event: PageTransitionEvent) => {
      if (event.persisted) recarregar();
    };
    window.addEventListener('pageshow', aoVoltar);
    return () => window.removeEventListener('pageshow', aoVoltar);
  }, []);

  async function encerrar() {
    if (trava.current) return;
    trava.current = true;
    setSaindo(true);
    setErro(null);
    try {
      await sair();
      // Sem soltar a trava: a página já está saindo.
      irParaEntrar();
    } catch (error) {
      trava.current = false;
      setSaindo(false);
      if (!(error instanceof ContaError)) throw error;
      setErro(error.message);
    }
  }

  return { conta, saindo, erro, sair: () => void encerrar() };
}
