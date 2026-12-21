'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { KanbanProject } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { MenuButton } from '@/components/menu-button';
import { useModoLeitura } from '@/domains/conta';
import { KanbanHeader } from '../quadro/kanban-header';
import { ExcluirProjeto } from './excluir-projeto';
import { pedirFocoNoTitulo } from './foco-titulo';
import { RenomearProjeto } from './renomear-projeto';
import { useProjectActions } from './use-project-actions';
import { useProjects } from './use-projects';

/**
 * O cabeçalho do projeto aberto: o nome com o ⋯ "Ações do projeto" (Renomear) e a lixeira "Excluir projeto", os dois sempre à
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
  // Ao fechar, o foco volta a quem abriu: o ⋯ (renomear) ou a lixeira (excluir).
  const returnFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!returnFocus.current || mode !== null) return;
    document.querySelector<HTMLElement>(returnFocus.current)?.focus();
    returnFocus.current = null;
  });

  function close() {
    returnFocus.current = mode === 'delete' ? '.project-delete-button' : '.project-actions .menu-button';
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

  function choose(kind: 'rename', closeMenu: () => void) {
    closeMenu();
    setError(null);
    setMode(kind);
  }

  const menu = (
    <div className="project-actions">
      <MenuButton floating label={<span aria-hidden="true">⋯</span>} accessibleLabel="Ações do projeto">
        {(closeMenu) => (
          <div className="kanban-menu-items">
            <Button variant="ghost" className="kanban-menu-item" onClick={() => choose('rename', closeMenu)}>Renomear</Button>
          </div>
        )}
      </MenuButton>
      <Button
        variant="destructive"
        size="icon"
        className="project-delete-button"
        aria-label="Excluir projeto"
        title="Excluir projeto"
        aria-haspopup="dialog"
        onClick={() => { setError(null); setMode('delete'); }}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="M4 6h12M8 6V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V6M5.5 6l.7 10a1.5 1.5 0 0 0 1.5 1.4h4.6a1.5 1.5 0 0 0 1.5-1.4l.7-10M8.5 9v5.5M11.5 9v5.5" />
        </svg>
      </Button>
    </div>
  );

  return (
    <KanbanHeader
      name={project.name}
      menu={leitura ? undefined : menu}
      editor={mode === 'rename' ? <RenomearProjeto name={project.name} onSave={rename} onCancel={close} /> : undefined}
      below={(
        <>
          {mode === 'delete' && <ExcluirProjeto name={project.name} laneCount={project.laneCount} cardCount={project.cardCount} onConfirm={() => void confirmDelete()} onCancel={close} />}
          {error && <Alert as="p" role="alert" className="kanban-alert kanban-card-error">{error}</Alert>}
        </>
      )}
    >
      {children}
    </KanbanHeader>
  );
}
