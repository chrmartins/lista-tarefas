'use client';

import { useEffect, useRef } from 'react';
import { MenuButton } from '@/components/menu-button';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useSessao } from './use-sessao';

const diaEMes = (data: Date) => data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

/** Só informa: o fuso e o relógio são os do navegador, e ninguém é bloqueado. */
function textoDoPrazo(gratisAte: string) {
  const fim = new Date(gratisAte);
  return Date.now() <= fim.getTime() ? `Grátis até ${diaEMes(fim)}` : `Período grátis encerrado em ${diaEMes(fim)}`;
}

/** O rodapé da barra lateral (e da gaveta): o nome e, no menu, o período grátis e "Sair". */
export function MenuDaConta() {
  const { conta, saindo, erro, sair } = useSessao();
  const sairRef = useRef<HTMLButtonElement>(null);

  // O botão desabilitado perdeu o foco: na falha ele volta, para tentar de novo pelo teclado.
  useEffect(() => {
    if (erro && document.activeElement === document.body) sairRef.current?.focus();
  }, [erro]);

  return (
    <MenuButton className="conta-menu" label={<span className="conta-menu-nome">{conta?.nome ?? 'Conta'}</span>}>
      {() => (
        <>
          {conta && <p className="conta-menu-prazo">{textoDoPrazo(conta.gratisAte)}</p>}
          <Button ref={sairRef} variant="ghost" className="conta-menu-sair" disabled={saindo} onClick={sair}>Sair</Button>
          {erro && <Alert as="p" role="alert" className="conta-erro">{erro}</Alert>}
        </>
      )}
    </MenuButton>
  );
}
