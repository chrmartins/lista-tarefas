'use client';

import { useEffect, useRef } from 'react';
import { MenuButton } from '@/components/menu-button';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { podeAssinar, podeGerenciar, textoDaSituacao } from './situacao';
import { usePedidoDeAssinatura } from './use-pedido-de-assinatura';
import { useSessao } from './use-sessao';

/** O rodapé da barra lateral (e da gaveta): o nome e, no menu, a situação da assinatura, o botão dela e "Sair". */
export function MenuDaConta() {
  const { conta, saindo, erro, sair } = useSessao();
  const pedido = usePedidoDeAssinatura();
  const sairRef = useRef<HTMLButtonElement>(null);

  // O botão desabilitado perdeu o foco: na falha ele volta, para tentar de novo pelo teclado.
  useEffect(() => {
    if (erro && document.activeElement === document.body) sairRef.current?.focus();
  }, [erro]);

  const texto = conta && textoDaSituacao(conta);

  return (
    <MenuButton className="conta-menu" label={<span className="conta-menu-nome">{conta?.nome ?? 'Conta'}</span>}>
      {() => (
        <>
          {texto && <p className="conta-menu-prazo">{texto}</p>}
          {conta && podeAssinar(conta) && (
            <Button variant="ghost" className="conta-menu-sair" disabled={pedido.pedindo} onClick={pedido.assinar}>Assinar por R$ 9,90/mês</Button>
          )}
          {conta && podeGerenciar(conta) && (
            <Button
              variant={conta.situacao === 'pendente' ? 'add' : 'ghost'}
              className="conta-menu-sair conta-menu-gerenciar"
              disabled={pedido.pedindo}
              onClick={pedido.gerenciar}
            >
              Gerenciar assinatura
            </Button>
          )}
          {pedido.erro && <Alert as="p" role="alert" className="conta-erro">{pedido.erro}</Alert>}
          <Button ref={sairRef} variant="ghost" className="conta-menu-sair" disabled={saindo} onClick={sair}>Sair</Button>
          {erro && <Alert as="p" role="alert" className="conta-erro">{erro}</Alert>}
        </>
      )}
    </MenuButton>
  );
}
