import * as React from 'react';
import { cn } from '../../lib/utils';

/** Select nativo no padrão visual do Input (shadcn): funciona igual em todos os navegadores. */
function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      data-slot="select"
      className={cn('w-full min-w-0 min-h-[3.2rem] px-[var(--space-control-inline)] py-[0.7rem] border border-solid border-ui-faint rounded-control text-ui-ink bg-ui-surface-raised', className)}
      {...props}
    />
  );
}

export { Select };
