import type { ReactNode } from 'react';

/** O cabeçalho da página: o título "Kanban" e, à direita (no celular, embaixo), a barra de ações quando o quadro carregou. */
export function KanbanHeader({ children }: { children?: ReactNode }) {
  return (
    <div className="kanban-header">
      <h2 className="app-page-title" tabIndex={-1}>Kanban</h2>
      {children}
    </div>
  );
}
