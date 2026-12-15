import type { ReactNode } from 'react';

/**
 * O cabeçalho da página: o título "Mural" com a dica embaixo e, à direita, as ações (no celular e no toque, abaixo do
 * título). A dica tem as duas versões; o `mural-celular.css` mostra a do toque com a mesma consulta da grade.
 */
export function MuralHeader({ titleId, children }: { titleId?: string; children?: ReactNode }) {
  return (
    <div className="mural-header">
      <div>
        <h2 id={titleId} className="app-page-title" tabIndex={-1}>Mural</h2>
        <p className="mural-hint">
          <span className="mural-hint-mouse">Arraste os recados para organizar; clique para editar.</span>
          <span className="mural-hint-touch">Toque num recado para editar; a ordem muda pelo ⋯.</span>
        </p>
      </div>
      {children}
    </div>
  );
}
