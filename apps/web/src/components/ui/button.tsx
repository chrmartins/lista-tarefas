import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

/**
 * Variantes mais minimalistas primeiro: `ghost` (sem fundo nem borda) onde o texto ou o ícone já diz o que é,
 * `destructive` (ghost com texto vermelho no hover) para excluir. Foco em contorno e `:active` seguem o
 * `DESIGN.md` (`globals.css`); o hover só vale em ponteiro fino.
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center cursor-pointer',
  {
    variants: {
      variant: {
        add: 'add-button gap-[0.4rem] min-h-[3.2rem] px-4 py-[0.65rem] border border-solid border-ui-primary rounded-control text-ui-on-primary bg-ui-primary text-[0.9rem] font-[600]',
        filter: 'gap-[0.4rem] min-h-[2.55rem] px-[0.9rem] py-[0.45rem] border border-solid border-ui-line rounded-control text-ui-ink bg-ui-surface text-[0.84rem] font-[600]',
        ghost: 'border border-solid border-transparent rounded-control bg-transparent text-ui-ink font-[600]',
        destructive: 'border border-solid border-transparent rounded-control bg-transparent text-ui-ink font-[600] hover:text-ui-danger',
      },
      size: {
        default: '',
        icon: 'min-w-[24px] min-h-[24px]',
      },
    },
    defaultVariants: { variant: 'add', size: 'default' },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return <Comp data-slot="button" type={asChild ? type : (type ?? 'button')} className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
