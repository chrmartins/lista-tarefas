import * as React from 'react';
import { cn } from '../../lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn('flex-[1_1_12rem] w-full min-w-0 min-h-[3.2rem] px-[var(--space-control-inline)] py-[0.7rem] border border-solid border-ui-faint rounded-control text-ui-ink bg-ui-surface-raised', className)}
      {...props}
    />
  );
}

export { Input };
