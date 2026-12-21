import type { Situacao } from '@lista-tarefas/contracts';
import { podeEscrever, situacaoDe, type DadosDaSituacao } from './situacao.js';

const AGORA = new Date('2026-03-10T12:00:00.000Z');
const DIA = 24 * 60 * 60 * 1000;
const FUTURO = new Date(AGORA.getTime() + DIA);
const PASSADO = new Date(AGORA.getTime() - DIA);

/** Por padrão, grátis vencido e sem assinatura. */
const conta = (dados: Partial<DadosDaSituacao> = {}): DadosDaSituacao => ({
  gratisAte: PASSADO, assinaturaStatus: null, assinaturaAte: null, assinaturaCancelada: false, isento: false, ...dados,
});
const situacao = (dados: Partial<DadosDaSituacao> = {}) => situacaoDe(conta(dados), AGORA);

describe('situação da conta', () => {
  it.each<[string, Partial<DadosDaSituacao>, Situacao]>([
    ['grátis no futuro, sem assinatura', { gratisAte: FUTURO }, 'gratis'],
    ['active', { assinaturaStatus: 'active', assinaturaAte: FUTURO }, 'ativa'],
    ['trialing', { assinaturaStatus: 'trialing', assinaturaAte: FUTURO }, 'ativa'],
    ['active com o período passado e o webhook atrasado', { assinaturaStatus: 'active', assinaturaAte: PASSADO }, 'ativa'],
    ['past_due', { assinaturaStatus: 'past_due', assinaturaAte: FUTURO }, 'pendente'],
    ['cancelada e paga até o fim', { assinaturaStatus: 'active', assinaturaAte: FUTURO, assinaturaCancelada: true }, 'cancelando'],
    ['cancelada no período de teste', { assinaturaStatus: 'trialing', assinaturaAte: FUTURO, assinaturaCancelada: true }, 'cancelando'],
    ['grátis vencido, sem assinatura', {}, 'leitura'],
    ['canceled', { assinaturaStatus: 'canceled', assinaturaAte: FUTURO }, 'leitura'],
    ['unpaid', { assinaturaStatus: 'unpaid', assinaturaAte: FUTURO }, 'leitura'],
    ['incomplete_expired', { assinaturaStatus: 'incomplete_expired' }, 'leitura'],
  ])('CA-1: %s dá %s', (_caso, dados, esperada) => {
    expect(situacao(dados)).toBe(esperada);
  });

  it('CA-1: só leitura não escreve', () => {
    const todas: Situacao[] = ['gratis', 'ativa', 'pendente', 'cancelando', 'leitura'];
    expect(todas.filter((s) => !podeEscrever(s))).toEqual(['leitura']);
  });

  it('CA-2: no instante exato de gratisAte é leitura, e um milissegundo antes ainda é gratis', () => {
    const dados = conta({ gratisAte: AGORA });
    expect(situacaoDe(dados, AGORA)).toBe('leitura');
    expect(situacaoDe(dados, new Date(AGORA.getTime() - 1))).toBe('gratis');
  });

  it('CA-2: no instante exato de assinaturaAte a cancelada é leitura, e um milissegundo antes ainda é cancelando', () => {
    const dados = conta({ assinaturaStatus: 'active', assinaturaAte: AGORA, assinaturaCancelada: true });
    expect(situacaoDe(dados, AGORA)).toBe('leitura');
    expect(situacaoDe(dados, new Date(AGORA.getTime() - 1))).toBe('cancelando');
  });

  it.each<[string, Partial<DadosDaSituacao>]>([
    ['incomplete', { assinaturaStatus: 'incomplete' }],
    ['paused', { assinaturaStatus: 'paused' }],
    ['canceled', { assinaturaStatus: 'canceled' }],
    ['unpaid', { assinaturaStatus: 'unpaid' }],
    ['incomplete_expired', { assinaturaStatus: 'incomplete_expired' }],
    ['cancelada com o período já encerrado', { assinaturaStatus: 'active', assinaturaAte: PASSADO, assinaturaCancelada: true }],
  ])('CA-3: %s é gratis enquanto gratisAte não passou e leitura depois', (_caso, dados) => {
    expect(situacao({ ...dados, gratisAte: FUTURO })).toBe('gratis');
    expect(situacao({ ...dados, gratisAte: PASSADO })).toBe('leitura');
  });

  it.each<[string, Partial<DadosDaSituacao>]>([
    ['sem assinatura', {}],
    ['com a assinatura encerrada', { assinaturaStatus: 'canceled' }],
    ['com pagamento pendente', { assinaturaStatus: 'past_due' }],
  ])('CA-4: isento com o grátis vencido, %s, é ativa', (_caso, dados) => {
    expect(situacao({ ...dados, isento: true })).toBe('ativa');
  });
});
