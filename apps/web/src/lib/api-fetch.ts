import { substituir } from './navegar';

/** O 401 do login é senha errada, não sessão vencida. */
const LOGIN = '/api/auth/entrar';

// Vários pedidos voltam com 401 juntos: a tela navega uma vez só.
let saindo = false;

/** Leva a `/entrar` sem deixar a página atual no histórico. */
export function irParaEntrar(destino = '/entrar') {
  if (saindo) return;
  saindo = true;
  substituir(destino);
}

const ouvintesDo402 = new Set<() => void>();

/** Quem quer saber que a API recusou uma escrita por falta de assinatura (402); devolve o cancelamento. */
export function aoReceber402(ouvinte: () => void): () => void {
  ouvintesDo402.add(ouvinte);
  return () => void ouvintesDo402.delete(ouvinte);
}

/**
 * O `fetch` do app: toda chamada à API passa por aqui. Com a sessão vencida (401) a resposta nunca chega a
 * quem pediu, para nenhuma tela mostrar erro enquanto a página já está saindo.
 */
export async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, init);
  // O 402 chega a quem pediu (que desfaz a mudança e mostra a mensagem); a tela só é avisada, para ler a conta de novo.
  if (response.status === 402) ouvintesDo402.forEach((ouvinte) => ouvinte());
  if (response.status !== 401 || url === LOGIN) return response;
  const { pathname, search } = window.location;
  irParaEntrar(`/entrar?volta=${encodeURIComponent(`${pathname}${search}`)}`);
  return new Promise<Response>(() => {});
}
