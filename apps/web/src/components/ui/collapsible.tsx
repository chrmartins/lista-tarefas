'use client';

import { createContext, useContext, useId, useState, type ComponentProps } from 'react';
import { cn } from '../../lib/utils';

/**
 * Collapsible no formato do shadcn/ui (`Collapsible`, `CollapsibleTrigger`, `CollapsibleContent`, com `data-state`
 * "open"/"closed"), sem o Radix: o projeto monta os componentes do shadcn sobre HTML nativo (como o `Dialog`). O gatilho é um
 * botão com `aria-expanded` e `aria-controls`; o conteúdo só existe aberto (o Radix também desmonta por padrão).
 */
type State = { open: boolean; setOpen: (open: boolean) => void; contentId: string };

const CollapsibleContext = createContext<State | null>(null);

function useCollapsible() {
  const state = useContext(CollapsibleContext);
  if (!state) throw new Error('CollapsibleTrigger e CollapsibleContent ficam dentro de um Collapsible.');
  return state;
}

function Collapsible({ open: controlled, defaultOpen = false, onOpenChange, className, ...props }: Omit<ComponentProps<'div'>, 'onChange'> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = controlled ?? uncontrolled;
  const contentId = useId();
  const setOpen = (next: boolean) => {
    if (controlled === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };
  return (
    <CollapsibleContext.Provider value={{ open, setOpen, contentId }}>
      <div data-slot="collapsible" data-state={open ? 'open' : 'closed'} className={className} {...props} />
    </CollapsibleContext.Provider>
  );
}

function CollapsibleTrigger({ className, onClick, ...props }: ComponentProps<'button'>) {
  const { open, setOpen, contentId } = useCollapsible();
  return (
    <button
      type="button"
      data-slot="collapsible-trigger"
      data-state={open ? 'open' : 'closed'}
      aria-expanded={open}
      aria-controls={contentId}
      className={cn('cursor-pointer', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOpen(!open);
      }}
      {...props}
    />
  );
}

function CollapsibleContent({ className, ...props }: ComponentProps<'div'>) {
  const { open, contentId } = useCollapsible();
  if (!open) return null;
  return <div id={contentId} data-slot="collapsible-content" data-state="open" className={className} {...props} />;
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
