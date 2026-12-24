'use client';

import { Button } from '@/components/ui/button';
import { useModoLeitura } from '@/domains/conta';
import { useFocoNoTitulo } from './foco-titulo';
import { pedirNovoProjeto } from './novo-projeto-evento';

/** Nenhum projeto: o convite no lugar do quadro, com o botão que abre o campo de novo projeto na barra lateral. */
export function ProjetoVazio() {
  const leitura = useModoLeitura();
  useFocoNoTitulo(0);
  return (
    <div className="empty-state">
      <p>Crie seu primeiro projeto</p>
      <span>Cada projeto tem o próprio quadro.</span>
      <Button className="add-button kanban-empty-action" disabled={leitura} onClick={pedirNovoProjeto}>Novo projeto</Button>
    </div>
  );
}
