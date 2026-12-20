'use client';

import { Button } from '@/components/ui/button';
import './menu-button.css';
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * Botão que mostra e esconde um painel logo abaixo dele (padrão "disclosure").
 * O painel vem logo depois do botão no HTML, então o Tab entra nele na ordem visual.
 * Fecha com Esc (o foco volta ao botão) e com um toque/clique fora.
 */
export function MenuButton({ label, accessibleLabel, className, floating, onOpenChange, children }: {
  label: ReactNode;
  /** Nome acessível quando o texto visível não basta (ex.: quantos filtros estão ativos). */
  accessibleLabel?: string;
  className?: string;
  /**
   * O painel sai da caixa em que o botão está (`position: fixed`, ancorado no botão, para cima se faltar espaço embaixo):
   * para botões dentro de uma faixa que rola (o quadro), onde o painel absoluto seria cortado. Sem isto, nada muda.
   */
  floating?: boolean;
  /** Avisa quando o painel abre ou fecha (ex.: o recado do mural sobe por cima dos outros enquanto o menu está aberto). */
  onOpenChange?: (open: boolean) => void;
  /** O painel; a função recebe `close`, que fecha o painel e devolve o foco ao botão (para itens que agem e saem). */
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [anchor, setAnchor] = useState<CSSProperties>();
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useLayoutEffect(() => {
    if (!open || !floating) return;
    const place = () => {
      const button = buttonRef.current?.getBoundingClientRect();
      const panel = panelRef.current?.getBoundingClientRect();
      if (!button || !panel) return;
      const gap = 6.4; // 0.4rem, como o painel absoluto
      const below = button.bottom + gap;
      const fitsBelow = below + panel.height <= window.innerHeight;
      const top = fitsBelow || button.top - gap - panel.height < 0 ? below : button.top - gap - panel.height;
      setAnchor({ position: 'fixed', top, right: document.documentElement.clientWidth - button.right, bottom: 'auto' });
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, floating]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={`menu${className ? ` ${className}` : ''}`}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        event.stopPropagation();
        // No Next a raiz do React é o `document`: quem também escuta lá (a gaveta) só sabe pelo `preventDefault`.
        event.preventDefault();
        close();
      }}
    >
      <Button
        ref={buttonRef}
        variant="ghost"
        className="menu-button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={accessibleLabel}
        onClick={() => setOpen((current) => !current)}
      >
        {label}
        <svg className="menu-chevron" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
          <path d={open ? 'm2 6.5 3-3 3 3' : 'm2 3.5 3 3 3-3'} />
        </svg>
      </Button>
      {open && <div ref={panelRef} id={panelId} className="menu-panel" style={floating ? anchor : undefined}>{typeof children === 'function' ? children(close) : children}</div>}
    </div>
  );
}
