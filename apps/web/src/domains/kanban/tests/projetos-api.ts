import { fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { quadro } from './cartoes-api';

export const projeto = (id: number, name: string, cardCount = 0, laneCount = 3) => ({ id, name, laneCount, cardCount });

type Projeto = ReturnType<typeof projeto>;
type Handler = (method: string, url: string, body: Record<string, unknown>) => Promise<Response> | undefined;

export const JA_EXISTE = 'Já existe um projeto com esse nome';
const recusa409 = () => Promise.resolve(Response.json({ message: JA_EXISTE }, { status: 409 }));
const repetido = (lista: Projeto[], name: string, exceto = 0) =>
  lista.some((item) => item.id !== exceto && item.name.toLowerCase() === name.trim().toLowerCase());

/**
 * Um servidor de projetos que responde como a API: a lista muda com criar, renomear e excluir (nome repetido é 409, ignorando
 * caixa e espaços); o quadro de qualquer projeto é o de `quadro()`. O `extra` responde antes de tudo.
 */
export function servidorDeProjetos(lista: Projeto[], extra?: Handler) {
  let proximo = 100;
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const body = init?.body ? (JSON.parse(init.body as string) as Record<string, unknown>) : {};
    const custom = extra?.(method, url, body);
    if (custom) return custom;
    if (url === '/api/kanban/boards') {
      if (method === 'GET') return Promise.resolve(Response.json(lista));
      const name = String(body.name).trim();
      if (repetido(lista, name)) return recusa409();
      const criado = projeto(proximo++, name);
      lista.push(criado);
      return Promise.resolve(Response.json(criado, { status: 201 }));
    }
    const id = Number(/\/boards\/(\d+)$/.exec(url)?.[1]);
    const atual = lista.find((item) => item.id === id);
    if (method === 'GET') return Promise.resolve(Response.json(quadro()));
    if (!atual) return Promise.resolve(Response.json({ message: 'Projeto não encontrado' }, { status: 404 }));
    if (method === 'PATCH') {
      const name = String(body.name).trim();
      if (repetido(lista, name, id)) return recusa409();
      atual.name = name;
      return Promise.resolve(Response.json(atual));
    }
    lista.splice(lista.indexOf(atual), 1);
    return Promise.resolve(new Response(null, { status: 204 }));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** As escritas em projeto (tudo que não é GET), com método, endereço e corpo. */
export const escritas = (fetchMock: ReturnType<typeof servidorDeProjetos>) =>
  fetchMock.mock.calls
    .filter(([, init]) => init?.method !== undefined && init.method !== 'GET')
    .map(([url, init]) => ({ method: init!.method!, url, body: init!.body ? (JSON.parse(init!.body as string) as Record<string, unknown>) : undefined }));

export const campoNovoProjeto = () => screen.getByRole('textbox', { name: 'Nome do projeto' });
export const botaoNovoProjeto = () => screen.getByRole('menuitem', { name: '+ Novo projeto' });

/** Abre o menu "Kanban" da barra (projetos e "+ Novo projeto"), se ele estiver fechado. */
export function abrirKanban() {
  const gatilho = screen.getByRole('button', { name: 'Kanban', hidden: true });
  if (gatilho.getAttribute('aria-expanded') !== 'true') fireEvent.click(gatilho);
}
export const menuDoProjeto = () => screen.getByRole('button', { name: 'Renomear projeto' });
export const nomesNaLista = () => {
  abrirKanban();
  return screen.queryAllByRole('menuitem').map((item) => item.getAttribute('title')).filter((nome) => nome !== null);
};
