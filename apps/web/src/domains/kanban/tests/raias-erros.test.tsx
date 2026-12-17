import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { titulosDa, writes } from './cartoes-api';
import { escolher, esperarRaias, itemDoMenu, menuDaRaia, nomesDasRaias, quadroDeRaias, servidorDeRaias } from './raias-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

const recusas: Array<[string, () => Promise<Response>, string]> = [
  ['400', () => Promise.resolve(Response.json({ message: 'name é obrigatório e deve ter de 1 a 50 caracteres' }, { status: 400 })), 'name é obrigatório e deve ter de 1 a 50 caracteres'],
  ['409', () => Promise.resolve(Response.json({ message: 'o quadro precisa ter ao menos uma raia' }, { status: 409 })), 'o quadro precisa ter ao menos uma raia'],
  ['404', () => Promise.resolve(Response.json({ message: 'raia não encontrada' }, { status: 404 })), 'raia não encontrada'],
  ['rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Tente novamente.'],
];

const gets = (api: ReturnType<typeof servidorDeRaias>) => api.mock.calls.filter(([url, init]) => (init?.method ?? 'GET') === 'GET' && url === '/api/kanban/boards/1').length;
/** Falha só a escrita de raia (PATCH/POST move/DELETE de raia), com a recusa dada. */
const recusarRaia = (recusa: () => Promise<Response>) => (method: string, url: string) => (method !== 'GET' && url.includes('/lanes/') ? recusa() : undefined);

const verbos: Array<[string, string, () => Promise<void>, () => void, string]> = [
  [
    'renomear',
    'Fazendo',
    async () => {
      await escolher('Fazendo', 'Renomear');
      fireEvent.change(screen.getByRole('textbox', { name: 'Nome da raia' }), { target: { value: 'Novo nome' } });
      fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    },
    () => expect(nomesDasRaias()).toEqual(['A fazer', 'Fazendo', 'Feito']),
    'Não foi possível renomear a raia “Fazendo”.',
  ],
  [
    'mover',
    'A fazer',
    () => escolher('A fazer', 'Mover para a direita'),
    () => expect(nomesDasRaias()).toEqual(['A fazer', 'Fazendo', 'Feito']),
    'Não foi possível mover a raia “A fazer”.',
  ],
  [
    'apagar',
    'A fazer',
    async () => {
      await escolher('A fazer', 'Apagar raia');
      fireEvent.click(screen.getByRole('button', { name: 'Mover e apagar' }));
    },
    () => {
      expect(nomesDasRaias()).toEqual(['A fazer', 'Fazendo', 'Feito']);
      expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo', 'Terceiro']);
      expect(titulosDa('Fazendo')).toEqual(['Quarto']);
    },
    'Não foi possível apagar a raia “A fazer”.',
  ],
];

for (const [verbo, , fazer, conferirOriginal, base] of verbos) {
  it.each(recusas)(`CA-7: ${verbo} recusado por %s volta ao estado de antes e mostra o alerta`, async (status, recusa, mensagem) => {
    const api = servidorDeRaias(quadroDeRaias(), recusarRaia(recusa));
    render(<KanbanBoard boardId={1} />);
    await fazer();
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(base);
    expect(alerta).toHaveTextContent(mensagem);
    await waitFor(conferirOriginal);
    // 404: o quadro é buscado de novo; nos outros erros, não.
    if (status === '404') await waitFor(() => expect(gets(api)).toBe(2));
    else expect(gets(api)).toBe(1);
  });
}

it('CA-7: depois do erro de renomear só o nome antigo existe no quadro', async () => {
  servidorDeRaias(quadroDeRaias(), recusarRaia(recusas[0]![1]));
  render(<KanbanBoard boardId={1} />);
  await escolher('Fazendo', 'Renomear');
  fireEvent.change(screen.getByRole('textbox', { name: 'Nome da raia' }), { target: { value: 'Novo nome' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await screen.findByRole('alert');
  expect(screen.getByRole('region', { name: 'Fazendo' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Novo nome' })).not.toBeInTheDocument();
});

it('CA-8: dois movimentos seguidos saem na ordem e a tela termina na ordem do último, mesmo com a primeira resposta demorando', async () => {
  const respostas: Array<(response: Response) => void> = [];
  const api = servidorDeRaias(quadroDeRaias(), (method, url) => (
    method === 'POST' && url.endsWith('/move') ? new Promise<Response>((resolve) => { respostas.push(resolve); }) : undefined
  ));
  render(<KanbanBoard boardId={1} />);
  await escolher('A fazer', 'Mover para a direita');
  await esperarRaias(['Fazendo', 'A fazer', 'Feito']);
  fireEvent.click(menuDaRaia('A fazer'));
  fireEvent.click(itemDoMenu('Mover para a direita'));
  await esperarRaias(['Fazendo', 'Feito', 'A fazer']);
  // A primeira resposta ainda não chegou: o segundo pedido não saiu.
  expect(writes(api)).toEqual([{ method: 'POST', url: '/api/kanban/lanes/1/move', body: { position: 1 } }]);
  await act(async () => { respostas[0]!(Response.json({ lanes: [] })); });
  await waitFor(() => expect(writes(api)).toHaveLength(2));
  expect(writes(api)[1]).toEqual({ method: 'POST', url: '/api/kanban/lanes/1/move', body: { position: 2 } });
  await act(async () => { respostas[1]!(Response.json({ lanes: [] })); });
  expect(nomesDasRaias()).toEqual(['Fazendo', 'Feito', 'A fazer']);
});

it('CA-8: se o primeiro movimento falha com a segunda já na fila e a segunda passa, a tela termina igual ao servidor (o quadro é buscado de novo)', async () => {
  const board = quadroDeRaias();
  let recusarPrimeiro: (response: Response) => void = () => {};
  let posts = 0;
  const api = servidorDeRaias(board, (method, url) => {
    if (method !== 'POST' || !url.endsWith('/move')) return undefined;
    posts += 1;
    if (posts === 1) return new Promise<Response>((resolve) => { recusarPrimeiro = resolve; });
    board.lanes = [board.lanes[1]!, board.lanes[2]!, board.lanes[0]!];
    return Promise.resolve(Response.json(board));
  });
  render(<KanbanBoard boardId={1} />);
  await escolher('A fazer', 'Mover para a direita');
  await esperarRaias(['Fazendo', 'A fazer', 'Feito']);
  fireEvent.click(menuDaRaia('A fazer'));
  fireEvent.click(itemDoMenu('Mover para a direita'));
  await esperarRaias(['Fazendo', 'Feito', 'A fazer']);
  await act(async () => { recusarPrimeiro(Response.json({ message: 'position deve ser um inteiro' }, { status: 400 })); });
  await screen.findByRole('alert');
  await waitFor(() => expect(gets(api)).toBe(2));
  await esperarRaias(['Fazendo', 'Feito', 'A fazer']);
});
