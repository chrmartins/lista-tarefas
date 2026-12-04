import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center cursor-pointer',
  {
    variants: {
      variant: {
        add: 'add-button gap-[0.4rem] min-h-[3.2rem] px-4 py-[0.65rem] border border-solid border-ui-primary rounded-control text-ui-on-primary bg-ui-primary text-[0.9rem] font-[600]',
        filter: 'gap-[0.4rem] min-h-[2.55rem] px-[0.9rem] py-[0.45rem] border border-solid border-ui-line rounded-control text-ui-ink bg-ui-surface text-[0.84rem] font-[600]',
      },
    },
    defaultVariants: { variant: 'add' },
  },
);

function Button({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, className }))} {...props} />;
}

export { Button, buttonVariants };
