import { escolher as escolherOpcao, opcoesDe } from '@/test-utils';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { raia, titulosDa, writes } from './cartoes-api';
import { escolher, esperarRaias, itemDoMenu, menuDaRaia, nomesDasRaias, quadroDeRaias, servidorDeRaias } from './raias-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

const campo = () => screen.getByRole('textbox', { name: 'Nome da raia' });
const digitar = (valor: string) => fireEvent.change(campo(), { target: { value: valor } });

it('CA-1: Salvar renomeia na hora (aparado), envia o PATCH, fecha o campo e o foco volta ao ⋯ da raia', async () => {
  let responder: (response: Response) => void = () => {};
  const api = servidorDeRaias(quadroDeRaias(), (method) => (method === 'PATCH' ? new Promise<Response>((resolve) => { responder = resolve; }) : undefined));
  render(<KanbanBoard boardId={1} />);
  await escolher('Fazendo', 'Renomear');
  expect(campo()).toHaveValue('Fazendo');
  expect(campo()).toHaveFocus();
  digitar('  Em andamento  ');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  // O servidor ainda não respondeu: o nome já mudou e o campo já fechou.
  expect(await screen.findByRole('region', { name: 'Em andamento' })).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'Nome da raia' })).not.toBeInTheDocument();
  await waitFor(() => expect(writes(api)).toEqual([{ method: 'PATCH', url: '/api/kanban/lanes/2', body: { name: 'Em andamento' } }]));
  await act(async () => { responder(Response.json({ id: 2, name: 'Em andamento' })); });
  expect(nomesDasRaias()).toEqual(['A fazer', 'Em andamento', 'Feito']);
  expect(menuDaRaia('Em andamento')).toHaveFocus();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('CA-1: Enter no campo salva', async () => {
  const api = servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('Feito', 'Renomear');
  digitar('Concluído');
  fireEvent.submit(campo().closest('form')!);
  await esperarRaias(['A fazer', 'Fazendo', 'Concluído']);
  await waitFor(() => expect(writes(api)).toHaveLength(1));
});

it.each([
  ['Cancelar', () => fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))],
  ['Esc', () => fireEvent.keyDown(campo(), { key: 'Escape' })],
])('CA-1: %s fecha o campo sem mudar o nome nem enviar nada, e o foco volta ao ⋯', async (_caminho, fechar) => {
  const api = servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('Fazendo', 'Renomear');
  digitar('Outro nome');
  fechar();
  expect(screen.queryByRole('textbox', { name: 'Nome da raia' })).not.toBeInTheDocument();
  expect(nomesDasRaias()).toEqual(['A fazer', 'Fazendo', 'Feito']);
  expect(menuDaRaia('Fazendo')).toHaveFocus();
  expect(writes(api)).toEqual([]);
});

it.each([['vazio', ''], ['só espaços', '    ']])('CA-2: nome %s mostra o erro e não envia nada', async (_caso, valor) => {
  const api = servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('Fazendo', 'Renomear');
  digitar(valor);
  fireEvent.submit(campo().closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent('Informe um nome de 1 a 50 caracteres.');
  expect(campo()).toHaveAccessibleDescription('Informe um nome de 1 a 50 caracteres.');
  expect(nomesDasRaias()).toEqual(['A fazer', 'Fazendo', 'Feito']);
  expect(writes(api)).toEqual([]);
});

it('CA-2: o campo aceita no máximo 50 caracteres', async () => {
  servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('Fazendo', 'Renomear');
  expect(campo()).toHaveAttribute('maxLength', '50');
});

it('CA-3: "Mover para a direita" na primeira troca com a vizinha na hora, envia a posição e leva o foco ao ⋯ da raia movida', async () => {
  let responder: (response: Response) => void = () => {};
  const board = quadroDeRaias();
  const api = servidorDeRaias(board, (method, url) => (method === 'POST' && url.endsWith('/move') ? new Promise<Response>((resolve) => { responder = resolve; }) : undefined));
  render(<KanbanBoard boardId={1} />);
  await escolher('A fazer', 'Mover para a direita');
  await esperarRaias(['Fazendo', 'A fazer', 'Feito']);
  await waitFor(() => expect(writes(api)).toEqual([{ method: 'POST', url: '/api/kanban/lanes/1/move', body: { position: 1 } }]));
  await act(async () => { responder(Response.json({ lanes: [] })); });
  expect(nomesDasRaias()).toEqual(['Fazendo', 'A fazer', 'Feito']);
  await waitFor(() => expect(menuDaRaia('A fazer')).toHaveFocus());
  expect(screen.getByText('Raia movida para a direita')).toBeInTheDocument();
});

it('CA-3: "Mover para a esquerda" na última troca com a vizinha e envia a posição', async () => {
  const api = servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('Feito', 'Mover para a esquerda');
  await esperarRaias(['A fazer', 'Feito', 'Fazendo']);
  await waitFor(() => expect(writes(api)).toEqual([{ method: 'POST', url: '/api/kanban/lanes/3/move', body: { position: 1 } }]));
  await waitFor(() => expect(menuDaRaia('Feito')).toHaveFocus());
});

it('CA-3: "esquerda" está desabilitado na primeira e "direita" na última', async () => {
  servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(menuDaRaia('A fazer'));
  expect(itemDoMenu('Mover para a esquerda')).toHaveAttribute('aria-disabled', 'true');
  expect(itemDoMenu('Mover para a direita')).not.toHaveAttribute('aria-disabled', 'true');
  fireEvent.keyDown(menuDaRaia('A fazer'), { key: 'Escape' });
  fireEvent.click(menuDaRaia('Feito'));
  expect(itemDoMenu('Mover para a direita')).toHaveAttribute('aria-disabled', 'true');
  expect(itemDoMenu('Mover para a esquerda')).not.toHaveAttribute('aria-disabled', 'true');
});

it('CA-4: raia sem cartões: "Apagar a raia …?" com o foco em Cancelar; Apagar remove a raia e envia o DELETE', async () => {
  const api = servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('Feito', 'Apagar raia');
  const confirmacao = screen.getByRole('alertdialog', { name: 'Apagar a raia “Feito”?' });
  expect(within(confirmacao).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  expect(within(confirmacao).queryByRole('combobox')).not.toBeInTheDocument();
  fireEvent.click(within(confirmacao).getByRole('button', { name: 'Apagar' }));
  await esperarRaias(['A fazer', 'Fazendo']);
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await waitFor(() => expect(writes(api)).toEqual([{ method: 'DELETE', url: '/api/kanban/lanes/3', body: undefined }]));
});

it.each([
  ['Cancelar', () => fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))],
  ['Esc', () => fireEvent.keyDown(screen.getByRole('button', { name: 'Cancelar' }), { key: 'Escape' })],
])('CA-4: %s fecha a confirmação sem apagar e o foco volta ao ⋯ da raia', async (_caminho, fechar) => {
  const api = servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('Feito', 'Apagar raia');
  fechar();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(nomesDasRaias()).toEqual(['A fazer', 'Fazendo', 'Feito']);
  expect(menuDaRaia('Feito')).toHaveFocus();
  expect(writes(api)).toEqual([]);
});

it('CA-5: com 3 cartões a confirmação diz quantos são e oferece só as outras raias; "Mover e apagar" leva os cartões ao fim, na ordem', async () => {
  const api = servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('A fazer', 'Apagar raia');
  const confirmacao = screen.getByRole('alertdialog');
  expect(confirmacao).toHaveTextContent('A raia “A fazer” tem 3 cartões');
  const seletor = within(confirmacao).getByRole('combobox', { name: 'Mover todos para' });
  expect(await opcoesDe(seletor)).toEqual(['Fazendo', 'Feito']);
  expect(seletor).toHaveTextContent('Fazendo');
  // Não existe apagar junto com os cartões: o único botão de confirmar é "Mover e apagar".
  expect(within(confirmacao).queryByRole('button', { name: 'Apagar' })).not.toBeInTheDocument();
  await escolherOpcao(seletor, 'Fazendo');
  fireEvent.click(within(confirmacao).getByRole('button', { name: 'Mover e apagar' }));
  await esperarRaias(['Fazendo', 'Feito']);
  expect(titulosDa('Fazendo')).toEqual(['Quarto', 'Primeiro', 'Segundo', 'Terceiro']);
  expect(raia('Fazendo')).toHaveAccessibleDescription('4 cartões');
  await waitFor(() => expect(writes(api)).toEqual([{ method: 'DELETE', url: '/api/kanban/lanes/1?moveCardsTo=2', body: undefined }]));
});

it('CA-5: escolher outro destino leva os cartões para ele', async () => {
  const api = servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('A fazer', 'Apagar raia');
  await escolherOpcao(screen.getByRole('combobox', { name: 'Mover todos para' }), 'Feito');
  fireEvent.click(screen.getByRole('button', { name: 'Mover e apagar' }));
  await esperarRaias(['Fazendo', 'Feito']);
  expect(titulosDa('Feito')).toEqual(['Primeiro', 'Segundo', 'Terceiro']);
  await waitFor(() => expect(writes(api)[0]?.url).toBe('/api/kanban/lanes/1?moveCardsTo=3'));
});

it('CA-6: com uma raia só, "Apagar raia" fica desabilitado e o motivo está à vista no menu', async () => {
  servidorDeRaias({ lanes: [{ id: 1, name: 'Única', cards: [] }] });
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'Única' });
  fireEvent.click(menuDaRaia('Única'));
  const apagar = itemDoMenu('Apagar raia');
  expect(apagar).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByText('O quadro precisa ter ao menos uma raia')).toBeInTheDocument();
  expect(apagar).toHaveAccessibleDescription('O quadro precisa ter ao menos uma raia');
});

it('CA-6: com mais de uma raia o motivo não aparece e "Apagar raia" está habilitado', async () => {
  servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(menuDaRaia('A fazer'));
  expect(itemDoMenu('Apagar raia')).not.toHaveAttribute('aria-disabled', 'true');
  expect(screen.queryByText('O quadro precisa ter ao menos uma raia')).not.toBeInTheDocument();
});

it.each([
  ['Apagar', 'Feito', 'Apagar'],
  ['Mover e apagar', 'A fazer', 'Mover e apagar'],
])('CA-9: dois cliques seguidos em "%s" enviam um DELETE só', async (_caso, raiaApagada, botao) => {
  const api = servidorDeRaias(quadroDeRaias(), (method) => (method === 'DELETE' ? new Promise<Response>(() => {}) : undefined));
  render(<KanbanBoard boardId={1} />);
  await escolher(raiaApagada, 'Apagar raia');
  const confirmar = screen.getByRole('button', { name: botao });
  act(() => {
    fireEvent.click(confirmar);
    fireEvent.click(confirmar);
  });
  await waitFor(() => expect(writes(api).filter((escrita) => escrita.method === 'DELETE')).toHaveLength(1));
  expect(nomesDasRaias()).not.toContain(raiaApagada);
});

it('CA-10: abrir "Apagar raia" em outra raia fecha a primeira confirmação: só uma fica aberta', async () => {
  servidorDeRaias(quadroDeRaias());
  render(<KanbanBoard boardId={1} />);
  await escolher('Feito', 'Apagar raia');
  expect(screen.getAllByRole('alertdialog')).toHaveLength(1);
  fireEvent.click(menuDaRaia('Fazendo'));
  fireEvent.click(itemDoMenu('Apagar raia'));
  const abertas = screen.getAllByRole('alertdialog');
  expect(abertas).toHaveLength(1);
  expect(within(raia('Fazendo')).getByRole('alertdialog')).toBe(abertas[0]);
  expect(within(raia('Feito')).queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(within(abertas[0]!).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
});
