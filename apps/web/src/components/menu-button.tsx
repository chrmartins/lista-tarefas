'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import './menu-button.css';

type MenuProps = {
  label: ReactNode;
  /** Nome acessível quando o texto visível não basta (ex.: quantos filtros estão ativos). */
  accessibleLabel?: string;
  className?: string;
  /** Classe do painel: ele abre num portal, fora da caixa do botão. */
  contentClassName?: string;
  children: ReactNode;
};

/** O botão de um menu, com a seta que o CSS de cada lugar pode esconder. */
function trigger(label: ReactNode, accessibleLabel: string | undefined) {
  return {
    render: <Button variant="ghost" className="menu-button" aria-label={accessibleLabel} />,
    children: (
      <>
        {label}
        <svg className="menu-chevron" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
          <path d="m2 3.5 3 3 3-3" />
        </svg>
      </>
    ),
  };
}

/** Botão que abre um `Popover` com campos (mês e ano, filtros). */
export function MenuButton({ label, accessibleLabel, className, contentClassName, children }: MenuProps) {
  return (
    <div className={`menu${className ? ` ${className}` : ''}`}>
      <Popover>
        <PopoverTrigger {...trigger(label, accessibleLabel)} />
        <PopoverContent align="end" className={`menu-panel${contentClassName ? ` ${contentClassName}` : ''}`}>
          {children}
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** Botão que abre um `DropdownMenu` de ações; os filhos são itens de menu do shadcn/ui. */
export function ActionMenu({ label, accessibleLabel, className, contentClassName, children, onOpenChange }: MenuProps & {
  /** Avisa quando o menu abre ou fecha (ex.: o recado do mural sobe por cima dos outros). */
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <div className={`menu${className ? ` ${className}` : ''}`}>
      <DropdownMenu onOpenChange={onOpenChange}>
        <DropdownMenuTrigger {...trigger(label, accessibleLabel)} />
        <DropdownMenuContent align="end" className={`menu-panel menu-actions${contentClassName ? ` ${contentClassName}` : ''}`}>
          {children}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
