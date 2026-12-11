'use client';

import { Button } from '../../components/ui/button';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/**
 * Botão que mostra e esconde um painel logo abaixo dele (padrão "disclosure").
 * O painel vem logo depois do botão no HTML, então o Tab entra nele na ordem visual.
 * Fecha com Esc (o foco volta ao botão) e com um toque/clique fora.
 */
export function MenuButton({ label, accessibleLabel, className, children }: {
  label: ReactNode;
  /** Nome acessível quando o texto visível não basta (ex.: quantos filtros estão ativos). */
  accessibleLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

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
        setOpen(false);
        buttonRef.current?.focus();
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
      {open && <div id={panelId} className="menu-panel">{children}</div>}
    </div>
  );
}
