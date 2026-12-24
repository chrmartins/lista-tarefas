'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useModoLeitura } from '@/domains/conta';
import { PROJECTS_LOAD_ERROR } from '../dados/kanban-api';
import { pedirFocoNoTitulo } from './foco-titulo';
import { NovoProjeto } from './novo-projeto';
import { NEW_PROJECT_EVENT } from './novo-projeto-evento';
import { useProjectActions, type ProjectResult } from './use-project-actions';
import { useProjects } from './use-projects';

/** O id do projeto aberto, lido do endereço `/kanban/<id>`. */
function openProjectId(pathname: string): number | null {
  const match = /^\/kanban\/(\d+)\/?$/.exec(pathname);
  return match ? Number(match[1]) : null;
}

/**
 * O menu "Kanban" da barra lateral (`DropdownMenu`): um item com link por projeto, na ordem de criação, com o nome e a
 * quantidade de cartões (o aberto leva `aria-current="page"`), e "+ Novo projeto", que abre o diálogo do nome. Fica sempre
 * montado: o estado vazio da página pede o diálogo por evento. `onNavigate` avisa a barra (no celular ela fecha a gaveta);
 * `onCreated`, que um projeto novo abriu (a barra fecha a gaveta sem tirar o foco do título).
 */
export function ProjectList({ onNavigate, onCreated }: {
  onNavigate?: (href: string) => void;
  onCreated?: () => void;
}) {
  const { projects, status, reload } = useProjects();
  const pathname = usePathname();
  const openId = openProjectId(pathname);
  const current = pathname === '/kanban' || pathname.startsWith('/kanban/');
  const router = useRouter();
  const actions = useProjectActions();
  const leitura = useModoLeitura();
  const [adding, setAdding] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  // O foco volta ao "Kanban" quando o diálogo foi aberto pelo menu; pelo estado vazio, ao botão de lá.
  const fromMenu = useRef(false);
  const created = useRef(false);

  function openDialog(menu: boolean) {
    fromMenu.current = menu;
    created.current = false;
    setAdding(true);
  }

  useEffect(() => {
    const open = () => openDialog(false);
    window.addEventListener(NEW_PROJECT_EVENT, open);
    return () => window.removeEventListener(NEW_PROJECT_EVENT, open);
  }, []);

  async function create(name: string): Promise<ProjectResult> {
    const result = await actions.create(name);
    if (result.ok) {
      created.current = true;
      pedirFocoNoTitulo(result.project.id);
      onCreated?.();
      router.push(`/kanban/${result.project.id}`);
    }
    return result;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<button ref={trigger} type="button" />}
          className="app-nav-link app-nav-menu"
          aria-current={current ? 'page' : undefined}
        >
          Kanban
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {/* ChevronRight do lucide; gira 90° aberto. */}
            <path d="m9 18 6-6-6-6" />
          </svg>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="project-menu">
          {status === 'loading' && <p className="project-list-note">Carregando projetos…</p>}
          {status === 'error' && (
            <>
              <p role="alert" className="project-list-note">{PROJECTS_LOAD_ERROR}</p>
              <DropdownMenuItem className="project-list-retry" closeOnClick={false} onClick={reload}>Tentar de novo</DropdownMenuItem>
            </>
          )}
          {projects?.map((project) => (
            <DropdownMenuItem
              key={project.id}
              className="project-link"
              render={<Link href={`/kanban/${project.id}`} />}
              title={project.name}
              aria-current={openId === project.id ? 'page' : undefined}
              onClick={() => onNavigate?.(`/kanban/${project.id}`)}
            >
              <span className="project-link-name">{project.name}</span>
              <span className="project-link-count">{project.cardCount}</span>
            </DropdownMenuItem>
          ))}
          {status === 'ready' && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="project-new" disabled={leitura} onClick={() => openDialog(true)}>+ Novo projeto</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <NovoProjeto
        open={adding}
        onOpenChange={setAdding}
        onCreate={create}
        finalFocus={() => (created.current ? false : fromMenu.current ? trigger.current : true)}
      />
    </>
  );
}
