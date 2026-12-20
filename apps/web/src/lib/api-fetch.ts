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

/**
 * O `fetch` do app: toda chamada à API passa por aqui. Com a sessão vencida (401) a resposta nunca chega a
 * quem pediu, para nenhuma tela mostrar erro enquanto a página já está saindo.
 */
export async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, init);
  if (response.status !== 401 || url === LOGIN) return response;
  const { pathname, search } = window.location;
  irParaEntrar(`/entrar?volta=${encodeURIComponent(`${pathname}${search}`)}`);
  return new Promise<Response>(() => {});
}
