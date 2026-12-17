'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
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
 * Os projetos embaixo de "Kanban" na barra lateral: um link por projeto, na ordem de criação, com o nome e a quantidade de
 * cartões. O aberto leva `aria-current="page"`. `onNavigate` avisa a barra (no celular ela fecha a gaveta); `onCreated`, que um
 * projeto novo abriu (a barra fecha a gaveta sem tirar o foco do título); `onRequestOpen`, que o estado vazio pediu o campo
 * de novo projeto (no celular a barra abre a gaveta antes).
 */
export function ProjectList({ onNavigate, onCreated, onRequestOpen }: {
  onNavigate?: (href: string) => void;
  onCreated?: () => void;
  onRequestOpen?: () => void;
}) {
  const { projects, status, reload } = useProjects();
  const openId = openProjectId(usePathname());
  const router = useRouter();
  const actions = useProjectActions();
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const open = () => {
      setAdding(true);
      onRequestOpen?.();
    };
    window.addEventListener(NEW_PROJECT_EVENT, open);
    return () => window.removeEventListener(NEW_PROJECT_EVENT, open);
  }, [onRequestOpen]);

  async function create(name: string): Promise<ProjectResult> {
    const result = await actions.create(name);
    if (result.ok) {
      pedirFocoNoTitulo(result.project.id);
      onCreated?.();
      router.push(`/kanban/${result.project.id}`);
    }
    return result;
  }

  return (
    <div className="project-list">
      {status === 'loading' && <p className="project-list-note">Carregando projetos…</p>}
      {status === 'error' && (
        <div role="alert" className="project-list-note">
          <p>{PROJECTS_LOAD_ERROR}</p>
          <Button variant="ghost" className="project-list-retry" onClick={reload}>Tentar de novo</Button>
        </div>
      )}
      {projects?.map((project) => (
        <Link
          key={project.id}
          href={`/kanban/${project.id}`}
          title={project.name}
          className="project-link"
          aria-current={openId === project.id ? 'page' : undefined}
          onClick={() => onNavigate?.(`/kanban/${project.id}`)}
        >
          <span className="project-link-name">{project.name}</span>
          <span className="project-link-count">{project.cardCount}</span>
        </Link>
      ))}
      {status === 'ready' && <NovoProjeto open={adding} onOpenChange={setAdding} onCreate={create} />}
    </div>
  );
}
