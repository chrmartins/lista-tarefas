import * as React from 'react';
import { cn } from '../../lib/utils';

/** Textarea nativo no padrão visual do Input (shadcn). */
function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn('w-full min-w-0 px-[var(--space-control-inline)] py-[0.7rem] border border-solid border-ui-line rounded-control text-ui-ink bg-ui-field', className)}
      {...props}
    />
  );
}

export { Textarea };
