'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ApiStatus } from '@/domains/health';
import { Button } from '@/components/ui/button';
import { ThemeMenu } from '@/components/theme-menu';
import { LogoFluxo } from '@/components/logo-fluxo';

const ITEMS = [
  { href: '/tarefas', label: 'Tarefas' },
  { href: '/kanban', label: 'Kanban' },
  { href: '/mural', label: 'Mural' },
] as const;

const MOBILE_QUERY = '(max-width: 767px)';

/** Verdadeiro no celular (< 768 px). Sem `matchMedia` (testes, servidor) vale falso. */
function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const query = matchMedia(MOBILE_QUERY);
    const sync = () => setMobile(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return mobile;
}

/**
 * Cabeçalho, barra lateral e área central. No desktop a barra fica sempre à vista; no celular
 * ela vira uma gaveta aberta pelo botão do cabeçalho (Esc e toque fora fecham, o foco volta ao botão).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const navId = useId();
  const drawerOpen = open && mobile;

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!mobile) setOpen(false);
  }, [mobile]);

  useEffect(() => {
    if (!drawerOpen) return;
    navRef.current?.querySelector<HTMLElement>('a')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, close]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <Button
          ref={buttonRef}
          variant="ghost"
          aria-label="Abrir menu"
          className="app-menu-toggle"
          aria-expanded={drawerOpen}
          aria-controls={navId}
          onClick={() => setOpen((current) => !current)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {/* Ícone Menu do lucide (três linhas), como os demais ícones do projeto: SVG em linha. */}
            <path d="M4 5h16M4 12h16M4 19h16" />
          </svg>
        </Button>
        <h1 className="app-title"><LogoFluxo className="app-logo" /></h1>
        <ApiStatus />
        <ThemeMenu />
      </header>
      <div className="app-body">
        <nav
          ref={navRef}
          id={navId}
          className="app-sidebar"
          aria-label="Principal"
          data-open={drawerOpen}
          inert={mobile && !drawerOpen}
        >
          {ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="app-nav-link"
              aria-current={pathname === item.href ? 'page' : undefined}
              onClick={() => { if (drawerOpen) close(true); }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {drawerOpen && <div className="app-backdrop" aria-hidden="true" onClick={() => close(true)} />}
        <main className="app-main">{children}</main>
      </div>
    </div>
  );
}
