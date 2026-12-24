'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useConta } from './use-conta';
import { usePedidoDeAssinatura } from './use-pedido-de-assinatura';

/** O aviso no topo do conteúdo de toda página do app, só para a conta com o pagamento pendente. */
export function AvisoDePagamento() {
  const conta = useConta();
  const pedido = usePedidoDeAssinatura();
  if (!conta || conta.isento || conta.situacao !== 'pendente') return null;
  return (
    <Alert role="status" className="conta-aviso">
      <p className="conta-aviso-texto">Pagamento pendente: atualize o cartão</p>
      <Button className="add-button conta-aviso-botao" disabled={pedido.pedindo} onClick={pedido.gerenciar}>Gerenciar assinatura</Button>
      {pedido.erro && <p role="alert" className="conta-erro conta-aviso-erro">{pedido.erro}</p>}
    </Alert>
  );
}
