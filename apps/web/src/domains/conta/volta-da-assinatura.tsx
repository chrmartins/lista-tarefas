'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CartaoDaConta } from './cartao-da-conta';
import { buscarConta } from './conta-api';

const A_CADA = 2000;
const PRAZO = 30_000;

type Fase = 'lendo' | 'confirmando' | 'confirmada' | 'atrasada' | 'cancelada' | 'invalida';

const MENSAGENS: Record<Exclude<Fase, 'lendo' | 'invalida'>, string> = {
  confirmando: 'Confirmando pagamento…',
  confirmada: 'Assinatura confirmada.',
  atrasada: 'Ainda não recebemos a confirmação. Ela pode levar alguns minutos.',
  cancelada: 'Assinatura não concluída. Nada foi cobrado.',
};

/** Quem ainda não tem assinatura (`gratis`, `leitura`) segue esperando o webhook. */
const CONFIRMADAS = ['ativa', 'pendente', 'cancelando'];

/**
 * A página para onde a Stripe devolve a pessoa (`?retorno=ok|cancelado`). No `ok` consulta `eu` a cada 2 s
 * até a assinatura aparecer (o webhook pode demorar) e desiste em 30 s, sem prometer o que não sabe.
 */
export function VoltaDaAssinatura() {
  const [fase, setFase] = useState<Fase>('lendo');

  useEffect(() => {
    const retorno = new URLSearchParams(window.location.search).get('retorno');
    if (retorno === 'cancelado') return setFase('cancelada');
    if (retorno !== 'ok') return setFase('invalida');
    setFase('confirmando');

    const controle = new AbortController();
    let consultando = false;
    const parar = () => {
      clearInterval(intervalo);
      clearTimeout(prazo);
      controle.abort();
    };
    const consultar = async () => {
      if (consultando) return;
      consultando = true;
      try {
        const conta = await buscarConta(controle.signal);
        if (!controle.signal.aborted && CONFIRMADAS.includes(conta.situacao)) {
          parar();
          setFase('confirmada');
        }
      } catch {
        // Falha de rede ou do servidor: tenta de novo na próxima rodada, até o prazo.
      } finally {
        consultando = false;
      }
    };
    const intervalo = setInterval(() => void consultar(), A_CADA);
    const prazo = setTimeout(() => {
      parar();
      setFase('atrasada');
    }, PRAZO);
    void consultar();
    return parar;
  }, []);

  return (
    <CartaoDaConta titulo="Assinatura">
      {fase !== 'lendo' && fase !== 'invalida' && <p role="status" className="conta-volta-mensagem">{MENSAGENS[fase]}</p>}
      {fase !== 'lendo' && fase !== 'confirmando' && <Link className="conta-link" href="/tarefas">Voltar ao app</Link>}
    </CartaoDaConta>
  );
}
