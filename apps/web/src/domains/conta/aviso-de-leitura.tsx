'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { aoReceber402 } from '@/lib/api-fetch';
import { useConta, CHAVE_DA_CONTA } from './use-conta';
import { usePedidoDeAssinatura } from './use-pedido-de-assinatura';
import { useModoLeitura } from './use-modo-leitura';

const SEM_ASSINATURA = 'Seu período grátis acabou. Seus dados estão aqui: assine para voltar a editar.';
const ASSINATURA_ENCERRADA = 'Sua assinatura acabou. Seus dados estão aqui: assine para voltar a editar.';

/**
 * O aviso do modo leitura, no topo do conteúdo de toda página do app, preso logo abaixo do cabeçalho ao rolar.
 * Também é quem lê a conta de novo quando uma escrita recebe 402 (a conta venceu com a tela aberta).
 */
export function AvisoDeLeitura() {
  const client = useQueryClient();
  const conta = useConta();
  const leitura = useModoLeitura();
  const pedido = usePedidoDeAssinatura();

  useEffect(() => aoReceber402(() => void client.invalidateQueries({ queryKey: CHAVE_DA_CONTA })), [client]);

  if (!leitura || !conta) return null;
  return (
    <Alert role="status" className="conta-aviso conta-aviso-leitura">
      <p className="conta-aviso-texto">{conta.assinaturaAte ? ASSINATURA_ENCERRADA : SEM_ASSINATURA}</p>
      <Button className="add-button conta-aviso-botao" disabled={pedido.pedindo} onClick={pedido.assinar}>Assinar por R$ 9,90/mês</Button>
      {pedido.erro && <p role="alert" className="conta-erro conta-aviso-erro">{pedido.erro}</p>}
    </Alert>
  );
}
