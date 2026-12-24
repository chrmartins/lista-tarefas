import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { lerConfigEmail } from './config.js';

export interface NovoEmail {
  para: string;
  assunto: string;
  texto: string;
  html: string;
}

export type ResultadoEnvio = { enviado: true; id: string } | { enviado: false; motivo: 'sem-configuracao' | 'falha' };

/** Quanto esperar o Resend antes de desistir: um e-mail lento não segura quem o pediu. */
export const TEMPO_LIMITE_MS = 10_000;

/**
 * Tudo que o Fluxo pede ao Resend, em um lugar só: os testes trocam esta classe por um falso e nenhum
 * teste chama a rede. Nunca lança: qualquer falha vira `{ enviado: false }`.
 */
export abstract class EmailGateway {
  abstract enviar(email: NovoEmail): Promise<ResultadoEnvio>;
}

@Injectable()
export class EmailGatewayReal extends EmailGateway {
  private readonly logger = new Logger(EmailGatewayReal.name);

  /** O SDK, criado só quando há chave. Os testes da classe trocam este método. */
  protected criarSdk(chaveApi: string): Resend {
    return new Resend(chaveApi);
  }

  async enviar({ para, assunto, texto, html }: NovoEmail): Promise<ResultadoEnvio> {
    const config = lerConfigEmail();
    if (!config) {
      this.logger.warn('E-mail não enviado: RESEND_API_KEY ou EMAIL_FROM ausente ou inválido');
      return { enviado: false, motivo: 'sem-configuracao' };
    }

    let temporizador: NodeJS.Timeout | undefined;
    try {
      const sdk = this.criarSdk(config.chaveApi);
      const limite = new Promise<never>((_, rejeitar) => {
        temporizador = setTimeout(() => rejeitar(new Error('tempo esgotado')), TEMPO_LIMITE_MS);
      });
      const { data, error } = await Promise.race([
        sdk.emails.send({ from: config.remetente, to: para, subject: assunto, text: texto, html }),
        limite,
      ]);
      if (error || !data) {
        // Só o status e o nome do erro: a `message` do Resend pode citar o destinatário.
        this.logger.warn(`E-mail não enviado: o Resend recusou (status ${error?.statusCode ?? 'desconhecido'}, ${error?.name ?? 'sem resposta'})`);
        return { enviado: false, motivo: 'falha' };
      }
      return { enviado: true, id: data.id };
    } catch (erro) {
      // Nem a mensagem da exceção vai ao log: ela pode trazer a chave ou o endereço.
      this.logger.warn(`E-mail não enviado: ${erro instanceof Error && erro.message === 'tempo esgotado' ? 'o Resend não respondeu em 10 s' : 'falha ao falar com o Resend'}`);
      return { enviado: false, motivo: 'falha' };
    } finally {
      clearTimeout(temporizador);
    }
  }
}
