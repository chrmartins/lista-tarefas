'use client';

import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

type Props = {
  /** Id do elemento que dá o nome ao diálogo. */
  labelledBy: string;
  /** Esc, clique no fundo ou o "cancelar" do sistema: quem chama decide se fecha (e pode barrar, perguntando antes). */
  onRequestClose: () => void;
  /** `fullscreen`: quase a janela inteira (tela cheia no celular) e a página atrás não rola. Sem ela, nada muda. */
  variant?: 'default' | 'fullscreen';
  className?: string;
  /** `alertdialog` para uma confirmação que interrompe (ex.: excluir); sem ela, o papel nativo `dialog`. */
  role?: 'alertdialog';
  children: ReactNode;
};

/**
 * Diálogo modal sobre o `<dialog>` nativo: `showModal()` prende o foco, deixa o resto da página inerte e
 * fecha com Esc. O componente existe só enquanto está aberto (quem usa o monta e desmonta).
 * O clique no fundo é o clique no próprio `<dialog>`; o miolo fica num `div` com o respiro.
 */
function Dialog({ labelledBy, onRequestClose, variant = 'default', className, role, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOnBackdrop = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  // A variante cheia trava a rolagem da página enquanto está montada e devolve o valor anterior ao sair.
  useEffect(() => {
    if (variant !== 'fullscreen') return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [variant]);

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    // Sem o preventDefault o navegador fecha o diálogo sozinho, sem perguntar.
    event.preventDefault();
    onRequestClose();
  }

  function onClick(event: MouseEvent<HTMLDialogElement>) {
    // Soltar o mouse fora depois de selecionar texto dentro não é um clique no fundo.
    const onBackdrop = event.target === event.currentTarget && pressedOnBackdrop.current;
    pressedOnBackdrop.current = false;
    if (onBackdrop) onRequestClose();
  }

  return (
    <dialog
      ref={ref}
      data-slot="dialog"
      role={role}
      aria-modal="true"
      aria-labelledby={labelledBy}
      className={cn('ui-dialog', variant === 'fullscreen' && 'ui-dialog-fullscreen', className)}
      onKeyDown={onKeyDown}
      onMouseDown={(event) => { pressedOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={onClick}
      onCancel={(event) => {
        // O "cancelar" do sistema (ex.: o botão voltar) sem passar pela tecla.
        event.preventDefault();
        onRequestClose();
      }}
    >
      <div className="ui-dialog-body">{children}</div>
    </dialog>
  );
}

export { Dialog };
