'use client';

import { useEffect, useState } from 'react';

/** Tela de mouse (ou caneta) e larga: arrasto livre e alça de redimensionar no Mural. */
export const DESKTOP_POINTER_QUERY = '(hover: hover) and (pointer: fine) and (min-width: 768px)';

/** Celular ou tela de toque (também o tablet): o Mural vira a grade de 2 colunas. A mesma consulta está no `mural-celular.css`. */
export const TOUCH_GRID_QUERY = '(max-width: 767px), (pointer: coarse)';

/** Se a consulta de mídia vale agora, acompanhando as mudanças. Sem `matchMedia` (servidor, testes) vale falso. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const list = window.matchMedia(query);
    const sync = () => setMatches(list.matches);
    sync();
    list.addEventListener('change', sync);
    return () => list.removeEventListener('change', sync);
  }, [query]);
  return matches;
}
