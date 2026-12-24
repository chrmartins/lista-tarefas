import { useContagemDeHoje } from './dados/use-contagem-de-hoje';

/** O número ao lado de "Tarefas" na barra lateral; some enquanto carrega, se falhar ou se for zero. */
export function ContagemDeHoje({ className }: { className?: string }) {
  const total = useContagemDeHoje();
  return total ? <span className={className} aria-hidden="true">{total.toLocaleString('pt-BR')}</span> : null;
}
