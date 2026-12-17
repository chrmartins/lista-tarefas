import type { ReactNode } from 'react';

/**
 * O cabeçalho da página: o nome do projeto em `h2` com "Kanban" pequeno embaixo (sem o nome, o próprio "Kanban" é o título)
 * e, à direita (no celular, embaixo), a barra de ações quando o quadro carregou. `menu` é o ⋯ ao lado do nome, `editor`
 * ocupa o lugar do nome enquanto ele é renomeado e `below` fica abaixo de tudo (a confirmação de excluir).
 */
export function KanbanHeader({ name, menu, editor, below, children }: { name?: string; menu?: ReactNode; editor?: ReactNode; below?: ReactNode; children?: ReactNode }) {
  return (
    <>
      <div className="kanban-header">
        <div className="kanban-heading">
          {editor ?? (
            <>
              <h2 className="app-page-title" tabIndex={-1}>{name ?? 'Kanban'}</h2>
              {menu}
            </>
          )}
          {name !== undefined && !editor && <p className="kanban-section-hint">Kanban</p>}
        </div>
        {children}
      </div>
      {below}
    </>
  );
}
