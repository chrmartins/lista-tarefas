import {
  EMAIL_TAKEN_MESSAGE, TOO_MANY_ATTEMPTS_MESSAGE, WRONG_CREDENTIALS_MESSAGE, type CadastroInput, type Conta, type EntrarInput,
} from '@lista-tarefas/contracts';
import { apiFetch } from '@/lib/api-fetch';

/** A falha do cadastro ou do login com a mensagem que a pessoa vê e o status que a API deu. */
export class ContaError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

/** `recusas` são os status que têm mensagem própria; o resto (rede, 5xx) vira a `falha` genérica. */
async function enviar(url: string, body: CadastroInput | EntrarInput, recusas: Record<number, string>, falha: string) {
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

export const entrar = (input: EntrarInput) => enviar(
  '/api/auth/entrar', input,
  { 401: WRONG_CREDENTIALS_MESSAGE, 429: TOO_MANY_ATTEMPTS_MESSAGE },
  'Não foi possível entrar. Tente novamente.',
);

export async function buscarConta(signal?: AbortSignal): Promise<Conta> {
  const response = await apiFetch('/api/auth/eu', { signal, cache: 'no-store' });
  if (!response.ok) throw new ContaError('Não foi possível carregar a conta.', response.status);
  const conta = (await response.json()) as Partial<Conta> | null;
  if (typeof conta?.nome !== 'string' || typeof conta.gratisAte !== 'string') throw new ContaError('Resposta inesperada.');
  return conta as Conta;
}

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
