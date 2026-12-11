import * as React from 'react';
import { cn } from '../../lib/utils';

/** Caixa de seleção sobre o `<input type="checkbox">` nativo: teclado, foco, `disabled` e `checked` do navegador. */
function Checkbox({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
  return <input type="checkbox" data-slot="checkbox" className={cn('cursor-pointer', className)} {...props} />;
}

export { Checkbox };
