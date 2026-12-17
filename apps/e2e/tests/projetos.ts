import type { APIRequestContext } from '@playwright/test';

export interface Projeto {
  id: number;
  name: string;
}

export interface Quadro {
  lanes: Array<{ id: number; name: string; cards: Array<{ id: number; title: string }> }>;
}

let sequencia = 0;

/** Cria um projeto pela API com nome único (com as raias A fazer, Fazendo e Feito). */
export async function criarProjeto(request: APIRequestContext, prefixo = 'Projeto'): Promise<Projeto> {
  const name = `${prefixo} ${Date.now()}-${process.pid}-${sequencia++}`;
  const resposta = await request.post('/api/kanban/boards', { data: { name } });
  if (!resposta.ok()) throw new Error(`não criou o projeto: ${resposta.status()}`);
  return (await resposta.json()) as Projeto;
}

/** O quadro do projeto, lido da API. */
export async function quadroDe(request: APIRequestContext, boardId: number): Promise<Quadro> {
  return (await (await request.get(`/api/kanban/boards/${boardId}`)).json()) as Quadro;
}

/** Cria um cartão no fim da raia (pelo nome) do projeto e devolve o id dele. */
export async function criarCartao(request: APIRequestContext, boardId: number, raia: string, title: string): Promise<number> {
  const lane = (await quadroDe(request, boardId)).lanes.find((found) => found.name === raia);
  if (!lane) throw new Error(`o projeto ${boardId} não tem a raia ${raia}`);
  const resposta = await request.post(`/api/kanban/lanes/${lane.id}/cards`, { data: { title } });
  return ((await resposta.json()) as { id: number }).id;
}

/** O endereço do quadro do projeto. */
export const quadroUrl = (projeto: Projeto) => `/kanban/${projeto.id}`;
