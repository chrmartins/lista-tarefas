import type { Conta } from '@lista-tarefas/contracts';

/** dd/mm no fuso e no relógio do navegador. */
const diaEMes = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

/** O texto da situação no menu; quem decide é a `situacao` do servidor. `isento` não mostra nada. */
export function textoDaSituacao(conta: Conta): string | null {
  if (conta.isento) return null;
  switch (conta.situacao) {
    case 'gratis':
      return `Grátis até ${diaEMes(conta.gratisAte)}`;
    case 'ativa':
      return conta.assinaturaAte ? `Assinatura ativa · renova em ${diaEMes(conta.assinaturaAte)}` : 'Assinatura ativa';
    case 'pendente':
      return 'Pagamento pendente: atualize o cartão';
    case 'cancelando':
      return conta.assinaturaAte ? `Assinatura cancelada · acesso até ${diaEMes(conta.assinaturaAte)}` : 'Assinatura cancelada';
    case 'leitura':
      return conta.assinaturaAte ? 'Assinatura encerrada' : 'Período grátis encerrado';
  }
}

/** Quem ainda pode assinar (grátis ou em modo leitura) e quem já tem assinatura para gerenciar. */
export const podeAssinar = (conta: Conta) => !conta.isento && (conta.situacao === 'gratis' || conta.situacao === 'leitura');
export const podeGerenciar = (conta: Conta) => !conta.isento
  && (conta.situacao === 'ativa' || conta.situacao === 'pendente' || conta.situacao === 'cancelando');
