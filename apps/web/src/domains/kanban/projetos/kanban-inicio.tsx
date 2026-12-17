'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { BoardError, BoardLoading } from '../quadro/board-states';
import { KanbanHeader } from '../quadro/kanban-header';
import { ProjetoVazio } from './projeto-vazio';
import { useProjects } from './use-projects';

/** `/kanban`: abre o primeiro projeto (o servidor Next não enxerga a API em tempo de build, então o desvio é no cliente) ou convida a criar o primeiro. */
export function KanbanInicio() {
  const router = useRouter();
  const { projects, status, reload } = useProjects();
  const first = projects?.[0];

  useEffect(() => {
    if (first) router.replace(`/kanban/${first.id}`);
  }, [first, router]);

  if (status === 'error') return <BoardError message="Não foi possível carregar os projetos." onRetry={reload} />;
  if (status === 'ready' && !first) {
    return (
      <>
        <KanbanHeader />
        <ProjetoVazio />
      </>
    );
  }
  return <BoardLoading />;
}
