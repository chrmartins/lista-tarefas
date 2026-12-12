import { useEffect, useLayoutEffect, useRef, useState, type AnimationEvent } from 'react';

/**
 * Animações da lista: posições anteriores das linhas (FLIP), ids que entram e saem,
 * e o cancelamento de tudo quando a pessoa pede movimento reduzido.
 */
export function useTodoMotion() {
  const [createdIds, setCreatedIds] = useState<Set<number>>(() => new Set());
  const [exitingIds, setExitingIds] = useState<Set<number>>(() => new Set());
  const itemRefs = useRef(new Map<number, HTMLLIElement>());
  const previousRects = useRef(new Map<number, DOMRect>());
  const movements = useRef(new Set<Animation>());

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!preference) return;
    const onChange = () => {
      if (preference.matches) {
        for (const animation of movements.current) animation.cancel();
        movements.current.clear();
        setExitingIds(new Set());
        setCreatedIds(new Set());
      }
    };
    preference.addEventListener('change', onChange);
    const activeMovements = movements.current;
    return () => {
      preference.removeEventListener('change', onChange);
      for (const animation of activeMovements) animation.cancel();
      activeMovements.clear();
    };
  }, []);

  useLayoutEffect(() => {
    const oldRects = previousRects.current;
    previousRects.current = new Map();
    for (const [id, element] of itemRefs.current) {
      const previous = oldRects.get(id);
      if (!previous || !element.isConnected || element.dataset.exiting === 'true') continue;
      const next = element.getBoundingClientRect();
      const delta = previous.top - next.top;
      if (delta && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const animation = element.animate(
          [{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }],
          { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
        movements.current.add(animation);
        void animation.finished.then(
          () => movements.current.delete(animation),
          () => movements.current.delete(animation),
        );
      }
    }
  });

  function rememberPositions() {
    previousRects.current = new Map(
      [...itemRefs.current].map(([id, element]) => [id, element.getBoundingClientRect()]),
    );
  }

  /** A saída da linha terminou: ela deixa de ser mantida na lista. */
  function finishExit(event: AnimationEvent<HTMLLIElement>, id: number) {
    if (event.currentTarget !== event.target) return;
    rememberPositions();
    setExitingIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }

  /** A entrada da linha terminou: sai da lista de ids recém-criados. */
  function finishEnter(id: number) {
    setCreatedIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }

  return { createdIds, setCreatedIds, exitingIds, setExitingIds, itemRefs, previousRects, rememberPositions, finishExit, finishEnter };
}
