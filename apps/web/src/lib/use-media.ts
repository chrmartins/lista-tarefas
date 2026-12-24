import { useEffect, useState } from 'react';

/** O `matchMedia` como estado; sem ele (testes, servidor, primeiro quadro) vale falso. */
export function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const list = matchMedia(query);
    const sync = () => setMatches(list.matches);
    sync();
    list.addEventListener?.('change', sync);
    return () => list.removeEventListener?.('change', sync);
  }, [query]);
  return matches;
}

/** Celular: a mesma largura em que a barra lateral vira gaveta. */
export const CELULAR = '(max-width: 767px)';
/** Tela de toque, sem hover: as ações da linha não podem depender dele. */
export const TOQUE = '(pointer: coarse)';
