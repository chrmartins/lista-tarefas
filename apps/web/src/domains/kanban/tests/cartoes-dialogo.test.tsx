import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';
import { abrirCartao, abrirNovo, botaoNovo, campoDescricao, campoTitulo, caminhosDeFechar, digitar, mockApi, raia, titulosDa, writes } from './cartoes-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

const pendente = () => new Promise<Response>(() => {});

it('CA-1: "Novo cartão" abre um diálogo modal com nome, título e descrição em branco e o foco no título', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await screen.findByRole('region', { name: 'Feito' });
  fireEvent.click(botaoNovo());
  const dialogo = screen.getByRole('dialog');
  expect(dialogo).toHaveAttribute('aria-modal', 'true');
  expect(dialogo).toHaveAccessibleName('Novo cartão');
  expect(campoTitulo()).toHaveValue('');
  expect(campoDescricao()).toHaveValue('');
  await waitFor(() => expect(campoTitulo()).toHaveFocus());
});

it('CA-2: Salvar cria o cartão na hora, no fim da raia certa, fecha o diálogo e devolve o foco ao botão da raia', async () => {
  const fetchMock = mockApi(undefined, (method) => (method === 'POST' ? pendente() : undefined));
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Fazendo');
  digitar(campoTitulo(), '  Quarto  ');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  // Antes da resposta do servidor (o POST nunca responde): o cartão já está no fim da raia.
  await waitFor(() => expect(titulosDa('Fazendo')).toEqual(['Terceiro', 'Quarto']));
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(raia('Fazendo')).toHaveAccessibleDescription('2 cartões');
  await waitFor(() => expect(botaoNovo()).toHaveFocus());
  expect(writes(fetchMock)).toEqual([{ method: 'POST', url: '/api/kanban/lanes/2/cards', body: { title: 'Quarto' } }]);
});

it.each([['vazio', ''], ['só espaços', '   ']])('CA-3: título %s mostra o erro e nada é enviado', async (_caso, valor) => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  digitar(campoTitulo(), valor);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Informe um título de 1 a 200 caracteres.');
  expect(campoTitulo()).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(writes(fetchMock)).toHaveLength(0);
  expect(titulosDa('Feito')).toEqual([]);
});

it('CA-3: o título aceita até 200 caracteres e a descrição até 50.000', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  expect(campoTitulo()).toHaveAttribute('maxlength', '200');
  expect(campoDescricao()).toHaveAttribute('maxlength', '50000');
});

it('CA-3: título e descrição vão aparados e a descrição vazia é enviada como ausente', async () => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  digitar(campoTitulo(), '  Com texto  ');
  digitar(campoDescricao(), '  \n detalhe \n ');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(writes(fetchMock)).toHaveLength(1));
  expect(writes(fetchMock)[0].body).toEqual({ title: 'Com texto', description: 'detalhe' });

  await abrirNovo('Feito');
  digitar(campoTitulo(), 'Sem texto');
  digitar(campoDescricao(), '   ');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(writes(fetchMock)).toHaveLength(2));
  expect(writes(fetchMock)[1].body).toEqual({ title: 'Sem texto' });
});

it.each(caminhosDeFechar)('CA-4: sem digitar nada, %s fecha sem criar e o foco volta ao botão "Novo cartão"', async (_caminho, fechar) => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Fazendo');
  fechar();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(writes(fetchMock)).toHaveLength(0);
  expect(titulosDa('Fazendo')).toEqual(['Terceiro']);
  await waitFor(() => expect(botaoNovo()).toHaveFocus());
});

it.each(caminhosDeFechar)('CA-5: cartão novo com texto digitado, %s pergunta antes; "Continuar editando" mantém o texto e o foco no campo; "Descartar" fecha', async (_caminho, fechar) => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Fazendo');
  digitar(campoTitulo(), 'Rascunho');
  digitar(campoDescricao(), 'mais um pouco');
  campoDescricao().focus();
  fechar();
  const aviso = screen.getByRole('alertdialog');
  expect(aviso).toHaveTextContent('Descartar alterações?');
  expect(screen.getByRole('dialog')).toBeInTheDocument();

  fireEvent.click(within(aviso).getByRole('button', { name: 'Continuar editando' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(campoTitulo()).toHaveValue('Rascunho');
  expect(campoDescricao()).toHaveValue('mais um pouco');
  await waitFor(() => expect(campoDescricao()).toHaveFocus());

  fechar();
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Descartar' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(writes(fetchMock)).toHaveLength(0);
  expect(titulosDa('Fazendo')).toEqual(['Terceiro']);
  await waitFor(() => expect(botaoNovo()).toHaveFocus());
});

it.each(caminhosDeFechar)('CA-5: cartão existente alterado, %s pergunta antes; "Continuar editando" mantém o texto; "Descartar" fecha sem salvar', async (_caminho, fechar) => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Primeiro');
  digitar(campoTitulo(), 'Primeiro editado');
  fechar();
  const aviso = screen.getByRole('alertdialog');
  expect(aviso).toHaveTextContent('Descartar alterações?');

  fireEvent.click(within(aviso).getByRole('button', { name: 'Continuar editando' }));
  expect(campoTitulo()).toHaveValue('Primeiro editado');
  await waitFor(() => expect(campoTitulo()).toHaveFocus());

  fechar();
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Descartar' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(writes(fetchMock)).toHaveLength(0);
  expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo']);
});

it('CA-5: cartão existente sem alteração fecha sem perguntar', async () => {
  mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Primeiro');
  digitar(campoTitulo(), 'Outro');
  digitar(campoTitulo(), 'Primeiro');
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('CA-6: clicar no cartão abre o diálogo preenchido com o foco na descrição; editar e salvar muda o cartão na hora e devolve o foco a ele', async () => {
  const fetchMock = mockApi(undefined, (method) => (method === 'PATCH' ? pendente() : undefined));
  render(<KanbanBoard boardId={1} />);
  const dialogo = await abrirCartao('Segundo');
  expect(dialogo).toHaveAccessibleName('Cartão');
  expect(campoTitulo()).toHaveValue('Segundo');
  expect(campoDescricao()).toHaveValue('com texto');
  await waitFor(() => expect(campoDescricao()).toHaveFocus());

  digitar(campoTitulo(), '  Segundo revisado  ');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Primeiro', 'Segundo revisado']));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: /^Segundo revisado/ })).toHaveFocus());
  expect(writes(fetchMock)).toEqual([{ method: 'PATCH', url: '/api/kanban/cards/2', body: { title: 'Segundo revisado' } }]);
});

it('CA-6: apagar a descrição envia descrição vazia e tirar a mudança não envia nada', async () => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Segundo');
  digitar(campoDescricao(), '');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(writes(fetchMock)).toHaveLength(1));
  expect(writes(fetchMock)[0].body).toEqual({ description: '' });
  await waitFor(() => expect(screen.queryByText(/com descrição/)).not.toBeInTheDocument());

  await abrirCartao('Primeiro');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(writes(fetchMock)).toHaveLength(1);
});

it('CA-7: "Excluir" pede confirmação com o foco em "Cancelar"; "Cancelar" e Esc fecham só a confirmação; "Excluir" apaga o cartão', async () => {
  const fetchMock = mockApi();
  render(<KanbanBoard boardId={1} />);
  await abrirCartao('Primeiro');
  fireEvent.click(screen.getByRole('button', { name: 'Excluir cartão' }));
  let aviso = screen.getByRole('alertdialog');
  expect(aviso).toHaveTextContent('Excluir este cartão?');
  expect(within(aviso).getByRole('button', { name: 'Cancelar' })).toHaveFocus();

  fireEvent.click(within(aviso).getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Excluir cartão' })).toHaveFocus();

  fireEvent.click(screen.getByRole('button', { name: 'Excluir cartão' }));
  fireEvent.keyDown(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }), { key: 'Escape' });
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(writes(fetchMock)).toHaveLength(0);

  fireEvent.click(screen.getByRole('button', { name: 'Excluir cartão' }));
  aviso = screen.getByRole('alertdialog');
  fireEvent.click(within(aviso).getByRole('button', { name: 'Excluir' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(() => expect(titulosDa('A fazer')).toEqual(['Segundo']));
  expect(raia('A fazer')).toHaveAccessibleDescription('1 cartão');
  expect(writes(fetchMock)).toEqual([{ method: 'DELETE', url: '/api/kanban/cards/1', body: undefined }]);
  await waitFor(() => expect(botaoNovo()).toHaveFocus());
});

it('CA-9: clique duplo e Enter duplo em "Salvar" enviam uma requisição só e criam um cartão só', async () => {
  const fetchMock = mockApi(undefined, (method) => (method === 'POST' ? pendente() : undefined));
  render(<KanbanBoard boardId={1} />);
  await abrirNovo('Feito');
  digitar(campoTitulo(), 'Único');
  const botao = screen.getByRole('button', { name: 'Salvar' });
  const form = botao.closest('form')!;
  act(() => {
    fireEvent.click(botao);
    fireEvent.click(botao);
    fireEvent.submit(form);
    fireEvent.submit(form);
  });
  await waitFor(() => expect(writes(fetchMock)).toHaveLength(1));
  expect(titulosDa('Feito')).toEqual(['Único']);
});
