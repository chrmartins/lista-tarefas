import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { adiada, barra, nota, recado, servidorDoMural, textoDo } from './mural-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

const abrirEdicao = async (texto: string) => {
  fireEvent.click(await screen.findByRole('button', { name: texto }));
  return screen.findByRole('textbox', { name: 'Texto do recado' }) as Promise<HTMLTextAreaElement>;
};

it('CA-2: clicar no texto abre o campo com o texto, o cursor no fim, 280 caracteres (também ao colar) e a barra com as cores, Excluir e Pronto', async () => {
  servidorDoMural([nota(1, 'Ligar para o contador', 'ceu')]);
  render(<MuralBoard />);
  const campo = await abrirEdicao('Ligar para o contador');

  expect(campo).toHaveValue('Ligar para o contador');
  expect(campo).toHaveFocus();
  expect(campo.selectionStart).toBe('Ligar para o contador'.length);
  expect(campo.selectionEnd).toBe('Ligar para o contador'.length);
  expect(campo).toHaveAttribute('maxLength', '280');
  fireEvent.change(campo, { target: { value: 'x'.repeat(300) } });
  expect(campo.value).toHaveLength(280);

  const cores = within(within(barra()).getByRole('group', { name: 'Cor do recado' })).getAllByRole('button');
  expect(cores.map((cor) => cor.getAttribute('aria-label'))).toEqual(['Cor Amarelo', 'Cor Rosa', 'Cor Menta', 'Cor Céu', 'Cor Pêssego']);
  expect(cores.map((cor) => cor.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'true', 'false']);
  expect(cores.map((cor) => cor.querySelector('svg') !== null)).toEqual([false, false, false, true, false]);
  expect(within(barra()).getByRole('button', { name: 'Excluir' })).toBeInTheDocument();
  expect(within(barra()).getByRole('button', { name: 'Pronto' })).toBeInTheDocument();
  expect(recado('Ligar para o contador')).toHaveAttribute('data-editing');
});

const fechamentos: Array<[string, (campo: HTMLTextAreaElement) => void, boolean]> = [
  ['Esc', (campo) => fireEvent.keyDown(campo, { key: 'Escape' }), true],
  ['Ctrl+Enter', (campo) => fireEvent.keyDown(campo, { key: 'Enter', ctrlKey: true }), true],
  ['⌘+Enter', (campo) => fireEvent.keyDown(campo, { key: 'Enter', metaKey: true }), true],
  ['Pronto', () => fireEvent.click(screen.getByRole('button', { name: 'Pronto' })), true],
  ['clique fora', () => fireEvent.pointerDown(screen.getByRole('heading', { name: 'Mural' })), false],
];

it.each(fechamentos)('CA-3: %s fecha a edição, mostra o texto aparado e manda PATCH só com o text', async (_, fechar, voltaFoco) => {
  const api = servidorDoMural([nota(1, 'Ligar para o contador'), nota(2, 'Outro')]);
  render(<MuralBoard />);
  const campo = await abrirEdicao('Ligar para o contador');
  fireEvent.change(campo, { target: { value: '  Ligar para a contadora  ' } });
  fechar(campo);

  await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Texto do recado' })).not.toBeInTheDocument());
  expect(await screen.findByRole('article', { name: 'Ligar para a contadora' })).toBeInTheDocument();
  await waitFor(() => expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { text: 'Ligar para a contadora' } }]));
  if (voltaFoco) await waitFor(() => expect(textoDo('Ligar para a contadora')).toHaveFocus());
  else expect(textoDo('Ligar para a contadora')).not.toHaveFocus();
});

it('CA-3: Enter sem Ctrl ou ⌘ não fecha a edição (quebra a linha)', async () => {
  servidorDoMural([nota(1, 'Ligar')]);
  render(<MuralBoard />);
  const campo = await abrirEdicao('Ligar');
  fireEvent.keyDown(campo, { key: 'Enter' });
  expect(screen.getByRole('textbox', { name: 'Texto do recado' })).toBeInTheDocument();
});

it.each(fechamentos)('CA-3: %s sem mudança (só espaços a mais) não manda nenhum pedido', async (_, fechar) => {
  const api = servidorDoMural([nota(1, 'Ligar para o contador')]);
  render(<MuralBoard />);
  const campo = await abrirEdicao('Ligar para o contador');
  fireEvent.change(campo, { target: { value: 'Ligar para o contador  ' } });
  fechar(campo);
  await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Texto do recado' })).not.toBeInTheDocument());
  await act(async () => {});
  expect(api.writes).toEqual([]);
});

it('CA-4: a cor pela barra muda o papel antes da resposta, passa o aria-pressed e o ✓ e manda PATCH só com a color', async () => {
  const resposta = adiada();
  const api = servidorDoMural([nota(1, 'Ligar', 'amarelo')], (escrita) => (escrita.method === 'PATCH' ? resposta.promessa : undefined));
  render(<MuralBoard />);
  await abrirEdicao('Ligar');
  fireEvent.click(within(barra()).getByRole('button', { name: 'Cor Rosa' }));

  await waitFor(() => expect(recado('Ligar')).toHaveAttribute('data-color', 'rosa'));
  const rosa = within(barra()).getByRole('button', { name: 'Cor Rosa' });
  const amarelo = within(barra()).getByRole('button', { name: 'Cor Amarelo' });
  expect(rosa).toHaveAttribute('aria-pressed', 'true');
  expect(rosa.querySelector('svg')).not.toBeNull();
  expect(amarelo).toHaveAttribute('aria-pressed', 'false');
  expect(amarelo.querySelector('svg')).toBeNull();
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { color: 'rosa' } }]);
  // A edição continua aberta enquanto a pessoa escolhe a cor.
  expect(screen.getByRole('textbox', { name: 'Texto do recado' })).toBeInTheDocument();
  resposta.soltar(Response.json({ ...nota(1, 'Ligar', 'rosa') }));
});

it('CA-4: a cor por "Mudar cor" no ⋯ muda o papel antes da resposta, passa o aria-pressed e o ✓ e manda PATCH só com a color', async () => {
  const resposta = adiada();
  const api = servidorDoMural([nota(1, 'Ligar', 'amarelo')], (escrita) => (escrita.method === 'PATCH' ? resposta.promessa : undefined));
  render(<MuralBoard />);
  fireEvent.click(await screen.findByRole('button', { name: 'Ações do recado' }));
  const grupo = screen.getByRole('group', { name: 'Mudar cor' });
  fireEvent.click(within(grupo).getByRole('menuitemradio', { name: 'Cor Menta' }));

  await waitFor(() => expect(recado('Ligar')).toHaveAttribute('data-color', 'menta'));
  const menta = within(grupo).getByRole('menuitemradio', { name: 'Cor Menta' });
  expect(menta).toHaveAttribute('aria-checked', 'true');
  expect(menta.querySelector('svg')).not.toBeNull();
  expect(within(grupo).getByRole('menuitemradio', { name: 'Cor Amarelo' })).toHaveAttribute('aria-checked', 'false');
  expect(within(grupo).getByRole('menuitemradio', { name: 'Cor Amarelo' }).querySelector('svg')).toBeNull();
  expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { color: 'menta' } }]);
  resposta.soltar(Response.json({ ...nota(1, 'Ligar', 'menta') }));
});

it('CA-6: o recado salvo esvaziado faz o PATCH com texto vazio e continua no mural, sem aviso de exclusão', async () => {
  const api = servidorDoMural([nota(1, 'Senha do Wi-Fi', 'ceu'), nota(2, 'Outro')]);
  render(<MuralBoard />);
  const campo = await abrirEdicao('Senha do Wi-Fi');
  fireEvent.change(campo, { target: { value: '   ' } });
  fireEvent.keyDown(campo, { key: 'Escape' });

  const vazio = await screen.findByRole('article', { name: 'Recado vazio' });
  expect(vazio).toHaveAttribute('data-color', 'ceu');
  expect(screen.getAllByRole('article')).toHaveLength(2);
  await waitFor(() => expect(api.writes).toEqual([{ method: 'PATCH', url: '/api/notes/1', body: { text: '' } }]));
  expect(screen.queryByText('Recado excluído.')).not.toBeInTheDocument();
  expect(within(vazio).getByRole('button', { name: 'Recado vazio' })).toHaveFocus();
});

it('CA-11: texto e depois cor no mesmo recado com a primeira resposta atrasada: os pedidos saem na ordem e a tela fica com os dois valores novos', async () => {
  const primeira = adiada();
  const api = servidorDoMural([nota(1, 'Ligar', 'amarelo')], (escrita) => (escrita.method === 'PATCH' && 'text' in (escrita.body as object) ? primeira.promessa : undefined));
  render(<MuralBoard />);
  const campo = await abrirEdicao('Ligar');
  fireEvent.change(campo, { target: { value: 'Ligar já' } });
  fireEvent.keyDown(campo, { key: 'Escape' });
  await screen.findByRole('article', { name: 'Ligar já' });
  fireEvent.click(screen.getByRole('button', { name: 'Ações do recado' }));
  fireEvent.click(within(screen.getByRole('group', { name: 'Mudar cor' })).getByRole('menuitemradio', { name: 'Cor Pêssego' }));

  await waitFor(() => expect(recado('Ligar já')).toHaveAttribute('data-color', 'pessego'));
  // A cor espera na fila: só o PATCH do texto saiu.
  await act(async () => {});
  expect(api.writes.map((w) => w.body)).toEqual([{ text: 'Ligar já' }]);

  primeira.soltar(Response.json(nota(1, 'Ligar já', 'amarelo')));
  await waitFor(() => expect(api.writes.map((w) => w.body)).toEqual([{ text: 'Ligar já' }, { color: 'pessego' }]));
  await act(async () => {});
  expect(recado('Ligar já')).toHaveAttribute('data-color', 'pessego');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
