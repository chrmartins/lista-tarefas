import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard, ProjectList } from '..';
import { escritas, JA_EXISTE, menuDoProjeto, nomesNaLista, projeto, servidorDeProjetos } from './projetos-api';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/kanban/1' }));

afterEach(() => {
  vi.unstubAllGlobals();
});

const lista = () => [projeto(1, 'Reforma', 3), projeto(2, 'Viagem')];
const titulo = (nome: string) => screen.findByRole('heading', { level: 2, name: nome });
const campo = () => screen.getByRole('textbox', { name: 'Nome do projeto' });

async function abrirRenomear() {
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(menuDoProjeto());
  fireEvent.click(screen.getByRole('button', { name: 'Renomear' }));
  return campo();
}

it('CA-5: o ⋯ "Ações do projeto" e a lixeira "Excluir projeto" estão à vista, o menu tem "Renomear" e Esc devolve o foco ao ⋯', async () => {
  servidorDeProjetos(lista());
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'A fazer' });
  const botao = menuDoProjeto();
  expect(botao).toBeVisible();
  expect(botao).toHaveAttribute('aria-expanded', 'false');
  // ao lado do nome, depois dele no HTML (o Tab segue a leitura)
  const nome = await titulo('Reforma');
  expect(nome.compareDocumentPosition(botao) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(botao.closest('.kanban-heading')).toBe(nome.parentElement);
  fireEvent.click(botao);
  expect(botao).toHaveAttribute('aria-expanded', 'true');
  const lixeira = screen.getByRole('button', { name: 'Excluir projeto' });
  expect(lixeira).toBeVisible();
  const itens = within(botao.parentElement!.parentElement!).getAllByRole('button').filter((item) => item !== botao && item !== lixeira);
  expect(itens.map((item) => item.textContent)).toEqual(['Renomear']);
  fireEvent.keyDown(itens[0]!, { key: 'Escape' });
  expect(botao).toHaveAttribute('aria-expanded', 'false');
  expect(botao).toHaveFocus();
});

it.each([
  ['Enter', () => fireEvent.submit(campo().closest('form')!)],
  ['"Salvar"', () => fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))],
])('CA-6: %s renomeia: PATCH com o nome aparado, título e lista com o nome novo, campo fechado e foco no ⋯', async (_como, confirmar) => {
  const api = servidorDeProjetos(lista());
  render(<><ProjectList /><KanbanBoard boardId={1} /></>);
  const entrada = await abrirRenomear();
  expect(entrada).toHaveValue('Reforma');
  expect(entrada).toHaveFocus();
  fireEvent.change(entrada, { target: { value: '  Obra nova  ' } });
  confirmar();
  expect(await titulo('Obra nova')).toBeInTheDocument();
  expect(escritas(api)).toEqual([{ method: 'PATCH', url: '/api/kanban/boards/1', body: { name: 'Obra nova' } }]);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(nomesNaLista()).toEqual(['Obra nova', 'Viagem']);
  await waitFor(() => expect(menuDoProjeto()).toHaveFocus());
});

it.each([
  ['Esc', () => fireEvent.keyDown(campo(), { key: 'Escape' })],
  ['"Cancelar"', () => fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))],
])('CA-7: %s fecha sem enviar nem mudar nada e devolve o foco ao ⋯', async (_como, cancelar) => {
  const api = servidorDeProjetos(lista());
  render(<><ProjectList /><KanbanBoard boardId={1} /></>);
  fireEvent.change(await abrirRenomear(), { target: { value: 'Outro nome' } });
  cancelar();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(await titulo('Reforma')).toBeInTheDocument();
  expect(nomesNaLista()).toEqual(['Reforma', 'Viagem']);
  expect(escritas(api)).toEqual([]);
  await waitFor(() => expect(menuDoProjeto()).toHaveFocus());
});

it('CA-7: nome vazio mostra "Dê um nome ao projeto" e não envia; o campo continua aberto', async () => {
  const api = servidorDeProjetos(lista());
  render(<KanbanBoard boardId={1} />);
  fireEvent.change(await abrirRenomear(), { target: { value: '   ' } });
  fireEvent.submit(campo().closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent('Dê um nome ao projeto');
  expect(campo()).toHaveAttribute('aria-invalid', 'true');
  expect(escritas(api)).toEqual([]);
});

it('CA-7: nome repetido (outra caixa) mostra a recusa do servidor, mantém o campo e o nome antigo', async () => {
  const api = servidorDeProjetos(lista());
  render(<><ProjectList /><KanbanBoard boardId={1} /></>);
  fireEvent.change(await abrirRenomear(), { target: { value: ' viagem ' } });
  fireEvent.submit(campo().closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent(JA_EXISTE);
  expect(escritas(api)).toHaveLength(1);
  expect(campo()).toHaveValue(' viagem ');
  expect(nomesNaLista()).toEqual(['Reforma', 'Viagem']);
});
