import {
  ALREADY_SUBSCRIBED_MESSAGE, contaSchema, EMAIL_TAKEN_MESSAGE, INVALID_RESET_LINK_MESSAGE, NO_SUBSCRIPTION_MESSAGE, SUBSCRIPTION_UNAVAILABLE_MESSAGE, urlDeAssinaturaSchema, TOO_MANY_ATTEMPTS_MESSAGE, WRONG_CREDENTIALS_MESSAGE, type CadastroInput, type Conta, type EntrarInput, type EsqueciSenhaInput,
} from '@lista-tarefas/contracts';
import { apiFetch } from '@/lib/api-fetch';

/** A falha do cadastro ou do login com a mensagem que a pessoa vê e o status que a API deu. */
export class ContaError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

/** `recusas` são os status que têm mensagem própria; o resto (rede, 5xx) vira a `falha` genérica. */
async function enviar(url: string, body: CadastroInput | EntrarInput | EsqueciSenhaInput | { token: string; senha: string }, recusas: Record<number, string>, falha: string) {
  let response: Response;
  try {
    response = await apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new ContaError(falha);
  }
  if (!response.ok) throw new ContaError(recusas[response.status] ?? falha, response.status);
}

export const cadastrar = (input: CadastroInput) => enviar(
  '/api/auth/cadastro', input,
  { 409: EMAIL_TAKEN_MESSAGE, 429: TOO_MANY_ATTEMPTS_MESSAGE },
  'Não foi possível criar a conta. Tente novamente.',
);

export const pedirRedefinicao = (input: EsqueciSenhaInput) => enviar(
  '/api/auth/esqueci-senha', input,
  { 429: TOO_MANY_ATTEMPTS_MESSAGE },
  'Não foi possível enviar o link. Tente novamente.',
);

export const redefinirSenha = (token: string, senha: string) => enviar(
  '/api/auth/redefinir-senha', { token, senha },
  { 400: INVALID_RESET_LINK_MESSAGE, 429: TOO_MANY_ATTEMPTS_MESSAGE },
  'Não foi possível redefinir a senha. Tente novamente.',
);

export const entrar = (input: EntrarInput) => enviar(
  '/api/auth/entrar', input,
  { 401: WRONG_CREDENTIALS_MESSAGE, 429: TOO_MANY_ATTEMPTS_MESSAGE },
  'Não foi possível entrar. Tente novamente.',
);

export async function buscarConta(signal?: AbortSignal): Promise<Conta> {
  const response = await apiFetch('/api/auth/eu', { signal, cache: 'no-store' });
  if (!response.ok) throw new ContaError('Não foi possível carregar a conta.', response.status);
  const conta = contaSchema.safeParse(await response.json());
  if (!conta.success) throw new ContaError('Resposta inesperada.');
  return conta.data;
}

const ASSINATURA_ERRO = 'Não foi possível abrir a página de assinatura. Tente novamente.';

/** Pede à API a página da Stripe (checkout ou portal) e devolve o endereço para onde a pessoa vai. */
async function pedirPaginaDaStripe(url: string, recusas: Record<number, string>): Promise<string> {
  let response: Response;
  try {
    response = await apiFetch(url, { method: 'POST' });
  } catch {
    throw new ContaError(ASSINATURA_ERRO);
  }
  if (!response.ok) throw new ContaError(recusas[response.status] ?? ASSINATURA_ERRO, response.status);
  const corpo = urlDeAssinaturaSchema.safeParse(await response.json().catch(() => null));
  // Só abre página web: nunca `javascript:` ou outro esquema, venha de onde vier.
  if (!corpo.success || !/^https?:\/\//i.test(corpo.data.url)) throw new ContaError(ASSINATURA_ERRO);
  return corpo.data.url;
}

export const pedirCheckout = () => pedirPaginaDaStripe('/api/assinatura/checkout', {
  409: ALREADY_SUBSCRIBED_MESSAGE, 503: SUBSCRIPTION_UNAVAILABLE_MESSAGE,
});

export const pedirPortal = () => pedirPaginaDaStripe('/api/assinatura/portal', {
  409: NO_SUBSCRIPTION_MESSAGE, 503: SUBSCRIPTION_UNAVAILABLE_MESSAGE,
});

const SAIR_ERRO = 'Não foi possível sair. Tente novamente.';

/** Encerra a sessão no servidor. Falha de rede ou do servidor vira `ContaError`. */
export async function sair(): Promise<void> {
  let response: Response;
  try {
    response = await apiFetch('/api/auth/sair', { method: 'POST' });
  } catch {
    throw new ContaError(SAIR_ERRO);
  }
  if (!response.ok) throw new ContaError(SAIR_ERRO, response.status);
}
