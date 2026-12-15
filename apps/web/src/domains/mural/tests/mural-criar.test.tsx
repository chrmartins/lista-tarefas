import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { barra, campo, nota, novoRecado, servidorDoMural } from './mural-api';

const scrollIntoView = vi.fn();

beforeEach(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
  vi.unstubAllGlobals();
  scrollIntoView.mockReset();
  delete (Element.prototype as Partial<Element>).scrollIntoView;
});

const rascunhos = () => screen.queryAllByRole('textbox', { name: 'Texto do recado' });

it('CA-1: "+ Novo recado" cria um rascunho no primeiro espaço livre, com o campo focado, a barra e a tela rolando até ele', async () => {
  servidorDoMural([nota(1, 'Ligar para o contador', 'rosa', { x: 1.5, y: 1.5 })]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar para o contador' });

  fireEvent.click(novoRecado());

  await waitFor(() => expect(campo()).toHaveFocus());
  expect(campo()).toHaveValue('');
  expect(campo()).toHaveAttribute('placeholder', 'Escreva o recado…');
  expect(barra()).toBeInTheDocument();
  const rascunho = campo().closest('article')!;
  expect(rascunho).toHaveAttribute('data-color', 'amarelo');
  // Ao lado do recado de 1,5 a 15,5 (com 1rem de folga), na mesma linha, 14x14.
  expect(rascunho.style.getPropertyValue('--note-x')).toBe('16.5rem');
  expect(rascunho.style.getPropertyValue('--note-y')).toBe('1.5rem');
  expect(rascunho.style.getPropertyValue('--note-w')).toBe('14rem');
  expect(rascunho.style.getPropertyValue('--note-h')).toBe('14rem');
  expect(scrollIntoView).toHaveBeenCalled();
  expect(scrollIntoView.mock.contexts.at(-1)).toBe(rascunho);
});

it('CA-1: clicar de novo com um rascunho vazio aberto salva esse vazio e deixa um só rascunho novo', async () => {
  const api = servidorDoMural([]);
  render(<MuralBoard />);
  await screen.findByText('Nenhum recado ainda');

  fireEvent.click(novoRecado());
  const primeiro = (await screen.findByRole('textbox', { name: 'Texto do recado' })).closest('article');
  fireEvent.click(novoRecado());

  await waitFor(() => expect(campo().closest('article')).not.toBe(primeiro));
  expect(rascunhos()).toHaveLength(1);
  expect(campo()).toHaveFocus();
  expect(await screen.findByRole('article', { name: 'Recado vazio' })).toBe(primeiro);
  expect(screen.getAllByRole('article')).toHaveLength(2);
  await waitFor(() => expect(api.writes.map((w) => w.method)).toEqual(['POST']));
});

it('CA-1: clicar de novo com um rascunho escrito salva esse e abre um só rascunho novo', async () => {
  const api = servidorDoMural([]);
  render(<MuralBoard />);
  await screen.findByText('Nenhum recado ainda');

  fireEvent.click(novoRecado());
  fireEvent.change(await screen.findByRole('textbox', { name: 'Texto do recado' }), { target: { value: 'Comprar pão' } });
  fireEvent.click(novoRecado());

  expect(await screen.findByRole('article', { name: 'Comprar pão' })).toBeInTheDocument();
  await waitFor(() => expect(campo()).toHaveValue(''));
  expect(rascunhos()).toHaveLength(1);
  expect(screen.getAllByRole('article')).toHaveLength(2);
  await waitFor(() => expect(api.writes.map((w) => w.method)).toEqual(['POST']));
});

it('CA-5: fechar o rascunho com texto faz o POST com texto, cor, x, y e 14x14, e o recado passa a ter o id do servidor', async () => {
  const api = servidorDoMural([]);
  render(<MuralBoard />);
  await screen.findByText('Nenhum recado ainda');

  fireEvent.click(novoRecado());
  fireEvent.click(await screen.findByRole('button', { name: 'Cor Menta' }));
  await waitFor(() => expect(campo().closest('article')).toHaveAttribute('data-color', 'menta'));
  fireEvent.change(campo(), { target: { value: '  Reunião às 9h  ' } });
  fireEvent.keyDown(campo(), { key: 'Enter', ctrlKey: true });

  const artigo = await screen.findByRole('article', { name: 'Reunião às 9h' });
  await waitFor(() => expect(api.writes).toHaveLength(1));
  expect(api.writes[0]).toEqual({
    method: 'POST', url: '/api/notes', body: { text: 'Reunião às 9h', color: 'menta', x: 1.5, y: 1.5, width: 14, height: 14 },
  });
  // Com o id do servidor o recado ganha o ⋯ (o rascunho em envio não tem), e o foco continua no texto dele.
  expect(await screen.findByRole('button', { name: 'Ações do recado' })).toBeInTheDocument();
  expect(artigo).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reunião às 9h' })).toHaveFocus();
  // Editar o recado criado manda o PATCH para o id do servidor.
  fireEvent.click(screen.getByRole('button', { name: 'Reunião às 9h' }));
  fireEvent.change(await screen.findByRole('textbox', { name: 'Texto do recado' }), { target: { value: 'Reunião às 10h' } });
  fireEvent.keyDown(campo(), { key: 'Escape' });
  await waitFor(() => expect(api.writes.at(-1)).toMatchObject({ method: 'PATCH', url: '/api/notes/100', body: { text: 'Reunião às 10h' } }));
});

it('CA-5: fechar o rascunho sem texto faz o POST com texto vazio e o recado fica no mural com o id do servidor', async () => {
  const api = servidorDoMural([nota(1, 'Já existe')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Já existe' });

  fireEvent.click(novoRecado());
  fireEvent.change(await screen.findByRole('textbox', { name: 'Texto do recado' }), { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Pronto' }));

  const vazio = await screen.findByRole('article', { name: 'Recado vazio' });
  await waitFor(() => expect(api.writes).toHaveLength(1));
  expect(api.writes[0]).toMatchObject({ method: 'POST', url: '/api/notes', body: { text: '', color: 'amarelo', width: 14, height: 14 } });
  // Com o id do servidor o recado ganha o ⋯ e continua no mural, sem texto à vista.
  expect(await within(vazio).findByRole('button', { name: 'Ações do recado' })).toBeInTheDocument();
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(within(vazio).getByRole('button', { name: 'Recado vazio' })).toHaveFocus();
  expect(screen.queryByText('Recado vazio descartado.')).not.toBeInTheDocument();
});
