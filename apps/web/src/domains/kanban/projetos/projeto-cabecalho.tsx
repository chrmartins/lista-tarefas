'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { KanbanProject } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useModoLeitura } from '@/domains/conta';
import { KanbanHeader } from '../quadro/kanban-header';
import { ExcluirProjeto } from './excluir-projeto';
import { pedirFocoNoTitulo } from './foco-titulo';
import { RenomearProjeto } from './renomear-projeto';
import { useProjectActions } from './use-project-actions';
import { useProjects } from './use-projects';

/**
 * O cabeçalho do projeto aberto: o nome com o lápis "Renomear projeto" e a lixeira "Excluir projeto", os dois sempre à
 * vista (também no toque). Renomear troca o nome por um campo; a lixeira abre o modal de confirmação. Um só aberto por vez. Ao
 * cancelar, o foco volta a quem abriu; depois de excluir vai ao título do projeto que abre (ou da página vazia).
 */
export function ProjetoCabecalho({ project, children }: { project: KanbanProject; children?: ReactNode }) {
  const router = useRouter();
  const leitura = useModoLeitura();
  const actions = useProjectActions();
  const { projects } = useProjects();
  const [mode, setMode] = useState<'rename' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Ao fechar, o foco volta a quem abriu: o lápis (renomear) ou a lixeira (excluir).
  const returnFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!returnFocus.current || mode !== null) return;
    document.querySelector<HTMLElement>(returnFocus.current)?.focus();
    returnFocus.current = null;
  });

  function close() {
    returnFocus.current = mode === 'delete' ? '.project-delete-button' : '.project-rename-button';
    setMode(null);
  }

  async function rename(name: string) {
    const result = await actions.rename(project.id, name);
    if (result.ok) close();
    return result;
  }

  async function confirmDelete() {
    const list = projects ?? [];
    const index = list.findIndex((item) => item.id === project.id);
    const next = list[index - 1] ?? list[index + 1];
    setMode(null);
    setError(null);
    const result = await actions.remove(project.id);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    pedirFocoNoTitulo(next?.id ?? 0);
    router.push(next ? `/kanban/${next.id}` : '/kanban');
  }

  function open(kind: 'rename' | 'delete') {
    setError(null);
    setMode(kind);
  }

  const menu = (
    <TooltipProvider>
      <div className="project-actions">
        <Tooltip>
          <TooltipTrigger render={<Button variant="ghost" size="icon" className="project-rename-button" aria-label="Renomear projeto" onClick={() => open('rename')} />}>
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M13 4l3 3-8.5 8.5-3.5.5.5-3.5L13 4zM11.5 5.5l3 3" />
            </svg>
          </TooltipTrigger>
          <TooltipContent side="bottom">Renomear projeto</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button variant="destructive" size="icon" className="project-delete-button" aria-label="Excluir projeto" aria-haspopup="dialog" onClick={() => open('delete')} />}>
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M4 6h12M8 6V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V6M5.5 6l.7 10a1.5 1.5 0 0 0 1.5 1.4h4.6a1.5 1.5 0 0 0 1.5-1.4l.7-10M8.5 9v5.5M11.5 9v5.5" />
            </svg>
          </TooltipTrigger>
          <TooltipContent side="bottom">Excluir projeto</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );

  return (
    <KanbanHeader
      name={project.name}
      menu={leitura ? undefined : menu}
      editor={mode === 'rename' ? <RenomearProjeto name={project.name} onSave={rename} onCancel={close} /> : undefined}
      below={(
        <>
          {mode === 'delete' && <ExcluirProjeto name={project.name} laneCount={project.laneCount} cardCount={project.cardCount} onConfirm={() => void confirmDelete()} onCancel={close} />}
          {error && <Alert role="alert" className="kanban-alert kanban-card-error">{error}</Alert>}
        </>
      )}
    >
      {children}
    </KanbanHeader>
  );
}
