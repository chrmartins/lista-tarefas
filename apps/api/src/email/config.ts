export interface ConfigEmail {
  chaveApi: string;
  /** `a@b.com` ou `Nome <a@b.com>`. */
  remetente: string;
}

/** O remetente de teste do Resend: sem domínio verificado, só entrega para o dono da conta. */
export const REMETENTE_PADRAO = 'Fluxo <onboarding@resend.dev>';

const ENDERECO = '[^\\s@<>]+@[^\\s@<>]+\\.[^\\s@<>]+';
const REMETENTE_VALIDO = new RegExp(`^(?:${ENDERECO}|[^<>]+ <${ENDERECO}>)$`);

/**
 * `RESEND_API_KEY` e `EMAIL_FROM`; `null` se a chave faltar ou o remetente preenchido vier mal formado
 * (a API sobe, mas o envio vira "não enviado"). Sem `EMAIL_FROM`, vale o remetente padrão.
 */
export function lerConfigEmail(env: NodeJS.ProcessEnv = process.env): ConfigEmail | null {
  const chaveApi = env.RESEND_API_KEY?.trim();
  if (!chaveApi) return null;
  const remetente = env.EMAIL_FROM?.trim() || REMETENTE_PADRAO;
  if (!REMETENTE_VALIDO.test(remetente)) return null;
  return { chaveApi, remetente };
}
