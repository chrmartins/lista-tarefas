import type { ReactNode } from 'react';
import { LogoFluxo } from '@/components/logo-fluxo';
import { Card } from '@/components/ui/card';

/** A tela de cadastro e a de entrada: um cartão centralizado com a marca e o título. */
export function CartaoDaConta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="conta-pagina">
      <Card role="region" className="todos-card conta-cartao">
        <LogoFluxo className="conta-marca" />
        <h1 className="conta-titulo">{titulo}</h1>
        {children}
      </Card>
    </main>
  );
}
