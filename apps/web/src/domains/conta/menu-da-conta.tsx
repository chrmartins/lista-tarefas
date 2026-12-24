'use client';

import '@/components/menu-button.css';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { podeAssinar, podeGerenciar, textoDaSituacao } from './situacao';
import { usePedidoDeAssinatura } from './use-pedido-de-assinatura';
import { useSessao } from './use-sessao';

/** O rodapé da barra lateral (e da gaveta): o nome e, no menu, a situação da assinatura, o botão dela e "Sair". */
export function MenuDaConta() {
  const { conta, saindo, erro, sair } = useSessao();
  const pedido = usePedidoDeAssinatura();
  const texto = conta && textoDaSituacao(conta);

  // `closeOnClick={false}` nos itens: o menu fica aberto enquanto o pedido anda e, na falha, mostra o erro.
  return (
    <div className="menu conta-menu">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" className="menu-button" />}>
          <span className="conta-menu-nome">{conta?.nome ?? 'Conta'}</span>
          <svg className="menu-chevron" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
            <path d="m2 3.5 3 3 3-3" />
          </svg>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" className="conta-menu-painel">
          {texto && (
            <DropdownMenuGroup>
              <DropdownMenuLabel>{texto}</DropdownMenuLabel>
              <DropdownMenuSeparator />
            </DropdownMenuGroup>
          )}
          {conta && podeAssinar(conta) && (
            <DropdownMenuItem closeOnClick={false} disabled={pedido.pedindo} onClick={pedido.assinar}>Assinar por R$ 9,90/mês</DropdownMenuItem>
          )}
          {conta && podeGerenciar(conta) && (
            <DropdownMenuItem
              className={conta.situacao === 'pendente' ? 'conta-menu-destaque' : undefined}
              closeOnClick={false}
              disabled={pedido.pedindo}
              onClick={pedido.gerenciar}
            >
              Gerenciar assinatura
            </DropdownMenuItem>
          )}
          {pedido.erro && <Alert role="alert" className="conta-erro">{pedido.erro}</Alert>}
          <DropdownMenuItem closeOnClick={false} disabled={saindo} onClick={sair}>Sair</DropdownMenuItem>
          {erro && <Alert role="alert" className="conta-erro">{erro}</Alert>}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
