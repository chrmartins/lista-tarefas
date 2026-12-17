import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard, KanbanInicio, ProjetoNaoEncontrado } from '..';
import { abrirCartao, abrirNovo, mockApi, quadro, titulosDa, writes, digitar, campoTitulo } from './cartoes-api';

const navigation = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: navigation.replace }), usePathname: () => '/kanban' }));

afterEach(() => {
  vi.unstubAllGlobals();
  navigation.replace.mockReset();
});

const project = (id: number, name: string, cardCount = 0) => ({ id, name, laneCount: 3, cardCount });

/** Um servidor de projetos: a lista, mais o quadro de cada projeto (ou 404). */
function servidor(projects: unknown[], boards: Record<string, unknown> = {}) {
  const fetchMock = vi.fn((url: string) => {
    if (url === '/api/kanban/boards') return Promise.resolve(Response.json(projects));
    const board = boards[url];
    return Promise.resolve(board ? Response.json(board) : new Response('{"message":"Projeto não encontrado"}', { status: 404 }));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

it('CA-9: o h2 é o nome do projeto, "Kanban" aparece pequeno embaixo e o quadro é o do projeto', async () => {
  const fetchMock = servidor([project(5, 'Outro'), project(7, 'Reforma', 3)], { '/api/kanban/boards/7': quadro() });
  render(<KanbanBoard boardId={7} />);
  const titulo = await screen.findByRole('heading', { level: 2, name: 'Reforma' });
  const dica = screen.getByText('Kanban');
  expect(dica.tagName).toBe('P');
  expect(titulo.compareDocumentPosition(dica) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(await screen.findByRole('region', { name: 'A fazer' })).toBeInTheDocument();
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(fetchMock).toHaveBeenCalledWith('/api/kanban/boards/7', expect.anything());
  expect(fetchMock).not.toHaveBeenCalledWith('/api/kanban/boards/5', expect.anything());
});

it('CA-9: carregando e erro mantêm o cabeçalho com o nome do projeto', async () => {
  vi.stubGlobal('fetch', vi.fn((url: string) => (url === '/api/kanban/boards'
    ? Promise.resolve(Response.json([project(7, 'Reforma')]))
    : Promise.resolve(new Response('{}', { status: 500 })))));
  render(<KanbanBoard boardId={7} />);
  expect(await screen.findByRole('heading', { level: 2, name: 'Reforma' })).toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o quadro.');
  expect(screen.getByRole('heading', { level: 2, name: 'Reforma' })).toBeInTheDocument();
});

it('CA-10: a nova raia vai para /boards/<id>/lanes', async () => {
  const fetchMock = mockApi(quadro(), (method, url) => (method === 'POST' && url.endsWith('/lanes')
    ? Promise.resolve(Response.json({ id: 40, name: 'Revisão' }, { status: 201 }))
    : undefined));
  render(<KanbanBoard boardId={1} />);
  fireEvent.click(await screen.findByRole('button', { name: /Nova raia/ }));
  const campo = screen.getByRole('textbox', { name: 'Nome da nova raia' });
  fireEvent.change(campo, { target: { value: 'Revisão' } });
  fireEvent.submit(campo.closest('form')!);
  await waitFor(() => expect(writes(fetchMock)).toEqual([{ method: 'POST', url: '/api/kanban/boards/1/lanes', body: { name: 'Revisão' } }]));
});

it('CA-10: criar e apagar cartão pedem a lista de projetos de novo, para a contagem acompanhar', async () => {
  const fetchMock = mockApi();
  const listas = () => fetchMock.mock.calls.filter(([url]) => url === '/api/kanban/boards').length;
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  expect(listas()).toBe(1);
  digitar(campoTitulo(), 'Novo');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(listas()).toBe(2));
  await abrirCartao('Primeiro');
  fireEvent.click(screen.getByRole('button', { name: 'Excluir cartão' }));
  fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
  await waitFor(() => expect(listas()).toBe(3));
});

it('CA-6: /kanban com projetos abre o primeiro; sem projetos não redireciona', async () => {
  servidor([project(4, 'Primeiro'), project(9, 'Segundo')]);
  const { unmount } = render(<KanbanInicio />);
  await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/kanban/4'));
  expect(navigation.replace).toHaveBeenCalledTimes(1);
  unmount();
  navigation.replace.mockReset();
  servidor([]);
  render(<KanbanInicio />);
  await screen.findByText('Crie seu primeiro projeto');
  expect(navigation.replace).not.toHaveBeenCalled();
});

it('CA-7: sem projetos mostra o convite e nenhum botão de raia ou cartão', async () => {
  servidor([]);
  render(<KanbanInicio />);
  expect(await screen.findByText('Crie seu primeiro projeto')).toBeInTheDocument();
  expect(screen.getByText('Cada projeto tem o próprio quadro.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Nova raia/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Novo cartão/ })).not.toBeInTheDocument();
});

it('CA-8: projeto que o servidor não conhece (404) mostra "Projeto não encontrado" com o link ao primeiro projeto', async () => {
  servidor([project(4, 'Primeiro')]);
  render(<KanbanBoard boardId={999} />);
  expect(await screen.findByRole('heading', { name: 'Projeto não encontrado' })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('link')).toHaveAttribute('href', '/kanban/4'));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('CA-8: sem nenhum projeto o link volta a /kanban', async () => {
  // a lista (vazia) só termina de chegar quando o teste libera o json()
  let liberar!: () => void;
  const liberada = new Promise<void>((resolve) => { liberar = resolve; });
  const resposta = Response.json([]);
  resposta.json = () => liberada.then(() => []);
  const fetchMock = vi.fn(() => Promise.resolve(resposta));
  vi.stubGlobal('fetch', fetchMock);
  render(<ProjetoNaoEncontrado />);
  expect(await screen.findByRole('heading', { name: 'Projeto não encontrado' })).toBeInTheDocument();
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/kanban/boards', expect.anything()));
  await act(async () => { liberar(); await liberada; });
  expect(screen.getByRole('link')).toHaveAttribute('href', '/kanban');
});
