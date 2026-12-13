import * as React from 'react';
import { cn } from '../../lib/utils';
import '../estado-de-erro.css';

/**
 * Aviso inline (sem Radix, sem portal, nada fica `inert`): o papel (`status`, `alert`, `alertdialog`) vem da prop `role`.
 * `as="p"` mantém o parágrafo quando o aviso é só uma frase.
 */
function Alert({ as: Comp = 'div', className, ...props }: React.ComponentProps<'div'> & { as?: 'div' | 'p' | 'span' }) {
  return <Comp data-slot="alert" className={cn('rounded-control', className)} {...(props as React.ComponentProps<'div'>)} />;
}

export { Alert };
