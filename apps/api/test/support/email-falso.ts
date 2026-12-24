import { EmailGateway, type NovoEmail, type ResultadoEnvio } from '../../src/email/email.gateway.js';

/** O e-mail dos testes: guarda o que recebeu, sem rede. `resultado` simula o Resend recusando ou fora do ar. */
export class EmailFalso extends EmailGateway {
  enviados: NovoEmail[] = [];
  resultado: ResultadoEnvio = { enviado: true, id: 'email-falso' };

  async enviar(email: NovoEmail): Promise<ResultadoEnvio> {
    this.enviados.push(email);
    return this.resultado;
  }
}
