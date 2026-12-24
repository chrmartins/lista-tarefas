import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Note } from '@lista-tarefas/contracts';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { adiada, nota, novoRecado, recado, servidorDoMural, textoDo, type Desvio } from './mural-api';
import { anuncio, caixa, descer, esvaziar, mais, mover, soltar, telaDeCelular } from './gestos-api';

beforeEach(() => {
  telaDeCelular();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function abrir(notes: Note[], desvio?: Desvio) {
  const api = servidorDoMural(notes, desvio);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: notes[0]!.text });
  return api;
}

const painel = () => screen.getByRole('region', { name: 'Mural' });
/** Os recados na ordem do HTML (a da grade), pelo texto. */
const ordem = () => within(painel()).getAllByRole('article').map((artigo) => document.getElementById(artigo.getAttribute('aria-labelledby')!)!.textContent);
const nomes = (botoes: HTMLElement[]) => botoes.map((botao) => botao.getAttribute('aria-label') ?? botao.textContent);

function abrirMenu(texto: string) {
  fireEvent.click(mais(texto));
  return document.getElementById(mais(texto).getAttribute('aria-controls')!)!;
}

function escolher(texto: string, item: string) {
  fireEvent.click(within(abrirMenu(texto)).getByRole('menuitem', { name: item }));
}

/** Os itens do menu aberto, na ordem: ações e opções marcáveis. */
const itens = (menu: HTMLElement) => Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'));

const tres = () => [nota(1, 'A'), nota(2, 'B'), nota(3, 'C')];

it('CA-2: na grade, arrastar o recado com o mouse ou com o dedo não o tira do lugar nem faz pedido, e não há alça', async () => {
  const api = await abrir([nota(1, 'Ligar'), nota(2, 'Outro')]);
  const antes = caixa('Ligar');
  for (const tipo of ['mouse', 'touch'] as const) {
    descer(textoDo('Ligar'), 100, 100, tipo);
    mover(115, 110, tipo);
    mover(130, 130, tipo);
    expect(recado('Ligar')).not.toHaveAttribute('data-dragging');
    soltar(130, 130, tipo);
    await esvaziar();
    expect(api.writes).toEqual([]);
    expect(caixa('Ligar')).toEqual(antes);
  }
  expect(within(recado('Ligar')).queryByRole('button', { name: 'Redimensionar recado' })).not.toBeInTheDocument();
});

it('CA-4: na grade, o ⋯ tem "Mover para o início", "Subir", "Descer", as cores e "Excluir", sem "Mover para frente" nem "Tamanho"; as pontas ficam desabilitadas, não escondidas', async () => {
  await abrir(tres());
  const meio = abrirMenu('B');
  expect(nomes(itens(meio))).toEqual([
    'Mover para o início', 'Subir', 'Descer', 'Cor Amarelo', 'Cor Rosa', 'Cor Menta', 'Cor Céu', 'Cor Pêssego', 'Excluir',
  ]);
  expect(itens(meio).every((botao) => !botao.hasAttribute('data-disabled'))).toBe(true);
  fireEvent.keyDown(mais('B'), { key: 'Escape' });

  const primeiro = abrirMenu('A');
  expect(within(primeiro).getByRole('menuitem', { name: 'Mover para o início' })).toHaveAttribute('aria-disabled', 'true');
  expect(within(primeiro).getByRole('menuitem', { name: 'Subir' })).toHaveAttribute('aria-disabled', 'true');
  expect(within(primeiro).getByRole('menuitem', { name: 'Descer' })).not.toHaveAttribute('aria-disabled', 'true');
  fireEvent.keyDown(mais('A'), { key: 'Escape' });

  const ultimo = abrirMenu('C');
  expect(within(ultimo).getByRole('menuitem', { name: 'Mover para o início' })).not.toHaveAttribute('aria-disabled', 'true');
  expect(within(ultimo).getByRole('menuitem', { name: 'Subir' })).not.toHaveAttribute('aria-disabled', 'true');
  expect(within(ultimo).getByRole('menuitem', { name: 'Descer' })).toHaveAttribute('aria-disabled', 'true');
});

it('CA-4: na grade, a ordem segue `position`, não a ordem em que a lista chegou', async () => {
  await abrir([nota(1, 'A', 'amarelo', { position: 2 }), nota(2, 'B', 'amarelo', { position: 0 }), nota(3, 'C', 'amarelo', { position: 1 })]);
  expect(ordem()).toEqual(['B', 'C', 'A']);
  expect(within(abrirMenu('B')).getByRole('menuitem', { name: 'Subir' })).toHaveAttribute('aria-disabled', 'true');
});

it('CA-5: "Subir", "Descer" e "Mover para o início" mudam a ordem antes da resposta, mandam o move com a posição nova, deixam o foco no ⋯ e anunciam', async () => {
  const primeiraResposta = adiada();
  let segurar = true;
  const api = await abrir(tres(), (escrita) => {
    if (!segurar || !escrita.url.endsWith('/move')) return undefined;
    segurar = false;
    return primeiraResposta.promessa;
  });

  escolher('C', 'Subir');
  await waitFor(() => expect(ordem()).toEqual(['A', 'C', 'B']));
  expect(api.writes).toEqual([{ method: 'POST', url: '/api/notes/3/move', body: { position: 1 } }]);
  expect(mais('C')).toHaveFocus();
  expect(anuncio()).toBe('Recado movido para cima');
  primeiraResposta.soltar(Response.json([]));
  await esvaziar();

  escolher('A', 'Descer');
  await waitFor(() => expect(ordem()).toEqual(['C', 'A', 'B']));
  await waitFor(() => expect(api.writes.at(-1)).toEqual({ method: 'POST', url: '/api/notes/1/move', body: { position: 1 } }));
  await waitFor(() => expect(mais('A')).toHaveFocus());
  expect(anuncio()).toBe('Recado movido para baixo');

  escolher('B', 'Mover para o início');
  await waitFor(() => expect(ordem()).toEqual(['B', 'C', 'A']));
  await waitFor(() => expect(api.writes.at(-1)).toEqual({ method: 'POST', url: '/api/notes/2/move', body: { position: 0 } }));
  expect(mais('B')).toHaveFocus();
  expect(anuncio()).toBe('Recado movido para o início');
  expect(api.writes).toHaveLength(3);
});

it('CA-6: na grade, "+ Novo recado" põe o rascunho em edição no início e o POST leva position 0', async () => {
  const api = await abrir([nota(1, 'A'), nota(2, 'B')]);
  fireEvent.click(novoRecado());
  const campo = await screen.findByRole('textbox', { name: 'Texto do recado' });
  expect(within(painel()).getAllByRole('article')[0]).toContainElement(campo);
  expect(ordem()).toEqual(['Recado novo', 'A', 'B']);

  fireEvent.change(campo, { target: { value: 'Novo' } });
  fireEvent.keyDown(campo, { key: 'Escape' });
  await waitFor(() => expect(api.writes).toHaveLength(1));
  expect(api.writes[0]).toMatchObject({ method: 'POST', url: '/api/notes', body: { text: 'Novo', position: 0 } });
  await waitFor(() => expect(within(recado('Novo')).getByRole('button', { name: 'Ações do recado' })).toBeInTheDocument());
  expect(ordem()).toEqual(['Novo', 'A', 'B']);
});

it.each([
  ['400', () => Response.json({ message: 'position deve ser um inteiro dentro das posições do mural' }, { status: 400 }), 'Não foi possível mover o recado “C”. position deve ser um inteiro dentro das posições do mural'],
  ['500', () => new Response(null, { status: 500 }), 'Não foi possível mover o recado “C”. Tente novamente.'],
  ['rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Não foi possível mover o recado “C”. Tente novamente.'],
])('CA-8: com %s no move, a ordem volta à de antes e o alerta cita o recado', async (_caso, resposta, mensagem) => {
  let liberar!: () => void;
  const espera = new Promise<void>((resolve) => { liberar = resolve; });
  await abrir(tres(), (escrita) => (escrita.url.endsWith('/move') ? espera.then(resposta) : undefined));
  escolher('C', 'Mover para o início');
  await waitFor(() => expect(ordem()).toEqual(['C', 'A', 'B']));
  liberar();
  expect(await screen.findByRole('alert')).toHaveTextContent(mensagem);
  expect(ordem()).toEqual(['A', 'B', 'C']);
});

it('CA-8: com 404 no move, o recado sai da tela, o alerta aparece e a lista é buscada de novo', async () => {
  const api = await abrir(tres(), (escrita) => (escrita.url.endsWith('/move') ? Promise.resolve(Response.json({ message: 'Recado não encontrado' }, { status: 404 })) : undefined));
  api.remover(3);
  const antes = api.gets();
  // A lista buscada de novo fica pendente: o que se vê é o recado tirado pela própria tela.
  api.segurarGets();
  escolher('C', 'Subir');
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível mover o recado “C”. Recado não encontrado');
  await waitFor(() => expect(api.gets()).toBe(antes + 1));
  expect(ordem()).toEqual(['A', 'B']);
});
