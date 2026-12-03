import * as React from 'react';
import { cn } from '../../lib/utils';

function Card({ className, ...props }: React.ComponentProps<'section'>) {
  return (
    <section
      data-slot="card"
      className={cn('todos-card p-[clamp(1.15rem,4vw,2.5rem)] border border-solid rounded-card bg-ui-surface', className)}
      {...props}
    />
  );
}

export { Card };
