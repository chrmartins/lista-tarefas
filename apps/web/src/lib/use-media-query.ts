'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** Tela de mouse (ou caneta) e larga: arrasto livre e alça de redimensionar no Mural. */
export const DESKTOP_POINTER_QUERY = '(hover: hover) and (pointer: fine) and (min-width: 768px)';

/** Celular ou tela de toque (também o tablet): o Mural vira a grade de 2 colunas. A mesma consulta está no `mural-celular.css`. */
export const TOUCH_GRID_QUERY = '(max-width: 767px), (pointer: coarse)';

/**
 * Se a consulta de mídia vale agora, acompanhando as mudanças. No cliente o valor já está certo no primeiro desenho
 * (o recado nasce arrastável); sem `matchMedia` (servidor) vale falso.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((onChange: () => void) => {
    if (typeof window.matchMedia !== 'function') return () => {};
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);
  const matches = () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  return useSyncExternalStore(subscribe, matches, () => false);
}
