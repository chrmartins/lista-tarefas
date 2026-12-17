'use client';

import Link from 'next/link';
import { useProjects } from './use-projects';

/** Endereço de projeto que não existe (inexistente, excluído ou que não é número): o caminho de volta ao primeiro projeto. */
export function ProjetoNaoEncontrado() {
  const { projects } = useProjects();
  const first = projects?.[0];
  return (
    <div className="kanban-not-found">
      <h2 className="app-page-title" tabIndex={-1}>Projeto não encontrado</h2>
      <p>Esse projeto não existe ou foi excluído.</p>
      <Link href={first ? `/kanban/${first.id}` : '/kanban'} className="kanban-not-found-link">
        {first ? 'Ir para o primeiro projeto' : 'Ir para o Kanban'}
      </Link>
    </div>
  );
}
