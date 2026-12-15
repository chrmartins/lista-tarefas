/** Tamanho de 1rem em px (a raiz do app tem `font-size: 80%`); sem medida (jsdom), 16. */
export function remEmPx(): number {
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  return rem > 0 ? rem : 16;
}

/** Largura do mural que contém o elemento, em rem, medida agora; `null` sem medida. */
export function larguraDoMuralEmRem(element: Element | null): number | null {
  const mural = element?.closest('.mural');
  const largura = mural?.getBoundingClientRect().width ?? 0;
  return largura > 0 ? largura / remEmPx() : null;
}
