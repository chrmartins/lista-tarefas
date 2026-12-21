import type { Situacao } from '@lista-tarefas/contracts';

/** O que a situação olha numa conta; tudo vem do banco. */
export interface DadosDaSituacao {
  gratisAte: Date;
  assinaturaStatus: string | null;
  assinaturaAte: Date | null;
  assinaturaCancelada: boolean;
  isento: boolean;
}

/**
 * A situação da conta no instante `agora` (o relógio do servidor). Os limites são exclusivos:
 * no instante exato de `gratisAte` ou de `assinaturaAte` o acesso já acabou.
 */
export function situacaoDe(conta: DadosDaSituacao, agora: Date): Situacao {
  if (conta.isento) return 'ativa';
  if (conta.assinaturaStatus === 'past_due') return 'pendente';
  if (conta.assinaturaStatus === 'active' || conta.assinaturaStatus === 'trialing') {
    // A data só bloqueia quem cancelou: renovação com webhook atrasado não trava quem paga.
    if (!conta.assinaturaCancelada) return 'ativa';
    if (!conta.assinaturaAte || agora < conta.assinaturaAte) return 'cancelando';
  }
  // Sem assinatura que dê acesso (encerrada, incompleta, pausada): vale o que resta do grátis.
  return agora < conta.gratisAte ? 'gratis' : 'leitura';
}

export const podeEscrever = (situacao: Situacao): boolean => situacao !== 'leitura';
