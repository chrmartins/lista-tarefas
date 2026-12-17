import { fireEvent, screen, within } from '@testing-library/react';
import { vi } from 'vitest';

export const card = (id: number, title: string, description?: string) => ({
  id,
  title,
  ...(description ? { description } : {}),
  createdAt: '2026-01-01T00:00:00.000Z',
});

export const quadro = () => ({
  lanes: [
    { id: 1, name: 'A fazer', cards: [card(1, 'Primeiro'), card(2, 'Segundo', 'com texto')] },
    { id: 2, name: 'Fazendo', cards: [card(3, 'Terceiro')] },
    { id: 3, name: 'Feito', cards: [] },
  ],
});

type Handler = (method: string, url: string, body: Record<string, unknown>) => Promise<Response> | undefined;

/** Um servidor de mentira: GET devolve o quadro (a lista de projetos, um só: "Reforma"); POST/PATCH/DELETE de cartão respondem como a API, a não ser que o `handler` responda antes. */
export function mockApi(board: unknown = quadro(), handler: Handler = () => undefined) {
  let next = 100;
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const body = init?.body ? (JSON.parse(init.body as string) as Record<string, unknown>) : {};
    const custom = handler(method, url, body);
    if (custom) return custom;
    if (method === 'GET' && url === '/api/kanban/boards') return Promise.resolve(Response.json([{ id: 1, name: 'Reforma', laneCount: 3, cardCount: 3 }]));
    if (method === 'GET') return Promise.resolve(Response.json(board));
    if (method === 'DELETE') return Promise.resolve(new Response(null, { status: 204 }));
    const laneId = Number(/lanes\/(\d+)\/cards/.exec(url)?.[1] ?? 0);
    const id = method === 'POST' ? next++ : Number(/cards\/(\d+)/.exec(url)?.[1]);
    // O PATCH responde com o cartão inteiro, como a API (aqui: o do quadro dado, com o que mudou por cima).
    const atual = (board as { lanes: Array<{ cards: Array<{ id: number; title: string }> }> }).lanes.flatMap((lane) => lane.cards).find((c) => c.id === id);
    return Promise.resolve(Response.json({ id, laneId, ...(atual ? { title: atual.title } : {}), ...body }, { status: method === 'POST' ? 201 : 200 }));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** As chamadas de escrita (tudo menos o GET), com método, endereço e corpo. */
export const writes = (fetchMock: ReturnType<typeof mockApi>) =>
  fetchMock.mock.calls
    .filter(([, init]) => init?.method !== undefined && init.method !== 'GET')
    .map(([url, init]) => ({ method: init!.method!, url, body: init!.body ? (JSON.parse(init!.body as string) as Record<string, unknown>) : undefined }));

export const raia = (nome: string) => screen.getByRole('region', { name: nome });
export const titulosDa = (nome: string) => within(raia(nome)).queryAllByRole('listitem').map((item) => item.querySelector('.kanban-card-title')?.textContent);
/** O "Novo cartão" da barra do quadro (o único). */
export const botaoNovo = () => screen.getByRole('button', { name: 'Novo cartão' });

/** Abre o "Novo cartão" da barra, escolhe a raia no campo "Raia" e devolve o diálogo. */
export async function abrirNovo(nome: string) {
  await screen.findByRole('region', { name: nome });
  fireEvent.click(botaoNovo());
  fireEvent.change(screen.getByRole('combobox', { name: 'Raia' }), { target: { value: String(raiaId(nome)) } });
  return screen.getByRole('dialog');
}

/** O id da raia no quadro de teste, lido do `data-lane-id` da região. */
const raiaId = (nome: string) => raia(nome).getAttribute('data-lane-id');

/** Clica no cartão pelo título e devolve o diálogo. */
export async function abrirCartao(titulo: string) {
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${titulo}`) }));
  return screen.getByRole('dialog');
}

export const campoTitulo = () => screen.getByRole('textbox', { name: 'Título' });
export const campoDescricao = () => screen.getByRole('textbox', { name: 'Descrição' });
export const digitar = (campo: HTMLElement, valor: string) => fireEvent.change(campo, { target: { value: valor } });

/** Os quatro jeitos de pedir para fechar o diálogo: Cancelar, Fechar, Esc e clique fora. */
export const caminhosDeFechar: Array<[string, () => void]> = [
  ['Cancelar', () => fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))],
  ['Fechar', () => fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))],
  ['Esc', () => fireEvent.keyDown(screen.getByRole('textbox', { name: 'Título' }), { key: 'Escape' })],
  ['clique fora', () => {
    const dialogo = screen.getByRole('dialog');
    fireEvent.mouseDown(dialogo);
    fireEvent.click(dialogo);
  }],
];
