import { useEffect, useRef, useState } from 'react';

/**
 * Lê um parâmetro do endereço depois de hidratar e o tira do endereço na hora: o token do e-mail não fica
 * na barra, no histórico nem no `Referer`. `undefined` até ler; depois o valor, ou `null` se não veio.
 */
export function useParametroUnico(nome: string): string | null | undefined {
  const [valor, setValor] = useState<string | null | undefined>(undefined);
  // O modo estrito roda o efeito duas vezes: a segunda já não acharia o parâmetro.
  const leu = useRef(false);
  useEffect(() => {
    if (leu.current) return;
    leu.current = true;
    const endereco = new URL(window.location.href);
    setValor(endereco.searchParams.get(nome));
    if (endereco.searchParams.has(nome)) {
      endereco.searchParams.delete(nome);
      window.history.replaceState(window.history.state, '', `${endereco.pathname}${endereco.search}${endereco.hash}`);
    }
  }, [nome]);
  return valor;
}
