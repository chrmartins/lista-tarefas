'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AvisoDeLeitura, AvisoDePagamento, MenuDaConta, useModoLeitura } from '@/domains/conta';
import { ApiStatus } from '@/domains/health';
import { ProjectList } from '@/domains/kanban';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ThemeMenu } from '@/components/theme-menu';
import { LogoFluxo } from '@/components/logo-fluxo';

const ITEMS = [
  { href: '/tarefas', label: 'Tarefas' },
  { href: '/mural', label: 'Mural' },
  { href: '/kanban', label: 'Kanban' },
] as const;

/** A seção está ativa na própria página e nas de dentro dela (`/kanban/2` mantém "Kanban" ativo). */
const isCurrent = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** As telas de conta têm a página só para elas: sem cabeçalho nem barra lateral. */
const SEM_MOLDURA = ['/entrar', '/cadastro', '/assinatura'];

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
  const leitura = useModoLeitura();
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const navId = useId();
  const drawerOpen = open && mobile;
  // Submenu de projetos (Collapsible do shadcn): aberto dentro do Kanban e fechado fora dele; a seta abre e fecha em qualquer página.
  const inKanban = isCurrent(pathname, '/kanban');
  const [projectsOpen, setProjectsOpen] = useState(inKanban);
  useEffect(() => {
    setProjectsOpen(inKanban);
  }, [inKanban]);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);
  // Projeto criado: a gaveta fecha sem puxar o foco ao botão, porque o foco vai ao título do projeto novo.
  const closeDrawer = useCallback(() => close(false), [close]);
  // O "Novo projeto" do estado vazio abre a gaveta (no celular) e o submenu, onde fica o campo.
  const openDrawer = useCallback(() => {
    setOpen(true);
    setProjectsOpen(true);
  }, []);
  const chooseLink = (href: string) => {
    if (!drawerOpen) return;
    refocusAfterNavigation.current = href !== pathname;
    close(true);
  };

  useEffect(() => {
    if (!mobile) setOpen(false);
  }, [mobile]);

  // Escolher um link da gaveta navega e o Next leva o foco ao conteúdo novo; quando a página muda, o foco volta ao botão do menu.
  const refocusAfterNavigation = useRef(false);
  useEffect(() => {
    if (!refocusAfterNavigation.current) return;
    refocusAfterNavigation.current = false;
    buttonRef.current?.focus();
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    // O foco já dentro da gaveta (o campo de novo projeto aberto pelo estado vazio) fica onde está.
    if (!navRef.current?.contains(document.activeElement)) navRef.current?.querySelector<HTMLElement>('a')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      // Um menu aberto dentro da gaveta já usou o Esc.
      if (event.key === 'Escape' && !event.defaultPrevented) close(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, close]);

  if (SEM_MOLDURA.includes(pathname)) return children;

  return (
    <div className="app-shell" data-leitura={leitura || undefined}>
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
          {ITEMS.map((item) => {
            const link = (
              <Link
                href={item.href}
                className="app-nav-link"
                aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}
                onClick={() => chooseLink(item.href)}
              >
                {item.label}
              </Link>
            );
            if (item.href !== '/kanban') return <Fragment key={item.href}>{link}</Fragment>;
            return (
              <Collapsible key={item.href} open={projectsOpen} onOpenChange={setProjectsOpen} className="app-nav-group">
                <div className="app-nav-row">
                  {link}
                  <CollapsibleTrigger className="app-nav-toggle" aria-label="Projetos">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      {/* ChevronRight do lucide; gira 90° aberto. */}
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </CollapsibleTrigger>
                </div>
                <CollapsibleContent className="app-nav-sub">
                  <ProjectList onNavigate={chooseLink} onCreated={closeDrawer} onRequestOpen={openDrawer} />
                </CollapsibleContent>
              </Collapsible>
            );
          })}
          <MenuDaConta />
        </nav>
        {drawerOpen && <div className="app-backdrop" aria-hidden="true" onClick={() => close(true)} />}
        <main className="app-main">
          <AvisoDeLeitura />
          <AvisoDePagamento />
          {children}
        </main>
      </div>
    </div>
  );
}
