import { StripeGateway, type AssinaturaNaStripe, type NovoCheckout, type NovoCliente } from '../../src/assinatura/stripe.gateway.js';

const espera = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** O que o falso sabe fazer; `falhar` derruba a chamada com esse nome (a Stripe fora do ar). */
export type Chamada = 'criarCliente' | 'assinaturasDoCliente' | 'sessoesAbertas' | 'expirarSessao' | 'criarCheckout' | 'criarPortal';

/**
 * A Stripe dos testes: guarda o que recebeu, sem rede. Demora um pouco ao criar o cliente, para
 * que dois pedidos ao mesmo tempo de fato se encontrem (sem a trava da conta, criariam dois).
 */
export class StripeFalso extends StripeGateway {
  clientesCriados: { novo: NovoCliente; chave: string; id: string }[] = [];
  checkouts: NovoCheckout[] = [];
  portais: { clienteId: string; retornoUrl: string }[] = [];
  /** Sessões abertas por cliente, da mais antiga para a mais nova. */
  abertas: string[] = [];
  expiradas: string[] = [];
  assinaturas: Record<string, AssinaturaNaStripe[]> = {};
  /** Quantas vezes as assinaturas de um cliente foram pedidas (o webhook consulta a cada evento). */
  consultas = 0;
  /** Demora de cada consulta, pela ordem em que chegam (a última vale para as seguintes); a resposta é a de quando ela começou, como a Stripe real. */
  atrasoDasConsultas: number[] = [];
  falhar: Chamada | null = null;

  private quebrar(chamada: Chamada): void {
    if (this.falhar === chamada) throw new Error(`Stripe fora do ar (${chamada})`);
  }

  async criarCliente(novo: NovoCliente, chave: string): Promise<string> {
    this.quebrar('criarCliente');
    await espera(25);
    const id = `cus_falso_${this.clientesCriados.length + 1}`;
    this.clientesCriados.push({ novo, chave, id });
    return id;
  }

  async assinaturasDoCliente(clienteId: string): Promise<AssinaturaNaStripe[]> {
    this.consultas += 1;
    this.quebrar('assinaturasDoCliente');
    const naHora = structuredClone(this.assinaturas[clienteId] ?? []);
    const atraso = this.atrasoDasConsultas[Math.min(this.consultas, this.atrasoDasConsultas.length) - 1] ?? 0;
    if (atraso > 0) await espera(atraso);
    return naHora;
  }

  sessoesAbertas(): Promise<string[]> {
    this.quebrar('sessoesAbertas');
    return Promise.resolve([...this.abertas]);
  }

  expirarSessao(sessaoId: string): Promise<void> {
    this.quebrar('expirarSessao');
    this.abertas = this.abertas.filter((id) => id !== sessaoId);
    this.expiradas.push(sessaoId);
    return Promise.resolve();
  }

  criarCheckout(novo: NovoCheckout): Promise<string> {
    this.quebrar('criarCheckout');
    this.checkouts.push(novo);
    const id = `cs_falsa_${this.checkouts.length}`;
    this.abertas.push(id);
    return Promise.resolve(`https://checkout.stripe.test/c?sessao=${id}`);
  }

  criarPortal(clienteId: string, retornoUrl: string): Promise<string> {
    this.quebrar('criarPortal');
    this.portais.push({ clienteId, retornoUrl });
    return Promise.resolve(`https://portal.stripe.test/p?cliente=${clienteId}`);
  }
}
