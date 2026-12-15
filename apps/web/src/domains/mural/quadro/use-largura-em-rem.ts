import { useLayoutEffect, useState, type RefObject } from 'react';

/** Largura interna do elemento em rem, acompanhando o redimensionamento; `null` enquanto não há medida (servidor, jsdom). */
export function useLarguraEmRem(ref: RefObject<HTMLElement | null>): number | null {
  const [largura, setLargura] = useState<number | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver !== 'function') return;
    const medir = () => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      setLargura(element.clientWidth > 0 && rem > 0 ? element.clientWidth / rem : null);
    };
    medir();
    const observer = new ResizeObserver(medir);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return largura;
}
