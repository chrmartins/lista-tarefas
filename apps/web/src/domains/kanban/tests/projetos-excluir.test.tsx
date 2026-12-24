import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard, KanbanInicio, ProjectList, QuadroDoProjeto } from '..';
import { escritas, nomesNaLista, projeto, servidorDeProjetos } from './projetos-api';

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: navigation.push, replace: vi.fn() }), usePathname: () => '/kanban/2' }));

beforeEach(() => {
  navigation.push.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const lista = () => [projeto(1, 'Reforma', 3, 3), projeto(2, 'Viagem', 5, 2), projeto(3, 'Estudos', 1, 1)];
const dialogo = () => screen.getByRole('alertdialog');

async function abrirExcluir(id: number) {
  render(<><ProjectList /><KanbanBoard boardId={id} /></>);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(lixeira());
}
const lixeira = () => screen.getAllByRole('button', { name: 'Excluir projeto' }).find((botao) => !botao.closest('[role="alertdialog"]'))!;
const confirmar = () => fireEvent.click(within(dialogo()).getByRole('button', { name: 'Excluir projeto' }));

it('CA-8: a lixeira à vista abre o modal (alertdialog) com as contagens, foco em "Cancelar"; Esc fecha sem excluir e devolve o foco à lixeira', async () => {
  const api = servidorDeProjetos(lista());
  await abrirExcluir(2);
  const caixa = dialogo();
  expect(caixa).toHaveTextContent('Excluir o projeto “Viagem”?');
  expect(caixa).toHaveTextContent('Somem junto 2 raias e 5 cartões. Isso não pode ser desfeito.');
  expect(caixa).toHaveAttribute('data-slot', 'alert-dialog-content');
  expect(caixa).toHaveAttribute('aria-modal', 'true');
  expect(caixa).toHaveAccessibleName('Excluir o projeto “Viagem”?');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus());
  fireEvent.keyDown(screen.getByRole('button', { name: 'Cancelar' }), { key: 'Escape' });
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(escritas(api)).toEqual([]);
  expect(nomesNaLista()).toEqual(['Reforma', 'Viagem', 'Estudos']);
  await waitFor(() => expect(lixeira()).toHaveFocus());
});

it('CA-8: singular com 1 raia e 1 cartão; "Cancelar" fecha sem excluir', async () => {
  const api = servidorDeProjetos(lista());
  await abrirExcluir(3);
  expect(dialogo()).toHaveTextContent('Somem junto 1 raia e 1 cartão. Isso não pode ser desfeito.');
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(escritas(api)).toEqual([]);
});

it('CA-9: confirmar manda o DELETE, tira o projeto da lista na hora, abre o anterior e leva o foco ao título dele', async () => {
  let responder!: () => void;
  const api = servidorDeProjetos(lista(), (method) => (method === 'DELETE'
    ? new Promise<Response>((resolve) => { responder = () => resolve(new Response(null, { status: 204 })); })
    : undefined));
  render(<><ProjectList /><QuadroDoProjeto id="2" /></>);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(lixeira());
  confirmar();
  // otimista: sai da lista antes da resposta do servidor
  await waitFor(() => expect(nomesNaLista()).toEqual(['Reforma', 'Estudos']));
  expect(escritas(api)).toEqual([{ method: 'DELETE', url: '/api/kanban/boards/2', body: undefined }]);
  expect(navigation.push).not.toHaveBeenCalled();
  await act(async () => { responder(); });
  await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/kanban/1'));
  expect(navigation.push).toHaveBeenCalledTimes(1);
});

it('CA-9: sendo o primeiro, abre o seguinte', async () => {
  servidorDeProjetos(lista());
  await abrirExcluir(1);
  confirmar();
  await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/kanban/2'));
});

it('CA-9: o quadro aberto depois de excluir recebe o foco no título', async () => {
  servidorDeProjetos(lista());
  const { rerender } = render(<QuadroDoProjeto id="2" />);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(lixeira());
  confirmar();
  await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/kanban/1'));
  rerender(<QuadroDoProjeto id="1" />);
  await screen.findByRole('region', { name: 'A fazer' });
  expect(screen.getByRole('heading', { level: 2, name: 'Reforma' })).toHaveFocus();
});

it('CA-10: excluir o único projeto mostra o estado vazio e a barra do quadro não aparece', async () => {
  servidorDeProjetos([projeto(1, 'Reforma', 3)]);
  const { rerender } = render(<QuadroDoProjeto id="1" />);
  await screen.findByRole('region', { name: 'A fazer' });
  fireEvent.click(lixeira());
  confirmar();
  await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/kanban'));
  rerender(<KanbanInicio />);
  expect(await screen.findByText('Crie seu primeiro projeto')).toBeInTheDocument();
  expect(screen.queryByRole('group', { name: 'Ações do quadro' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Nova raia/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Novo cartão/ })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: 'Kanban' })).toHaveFocus();
});

it('CA-11: o servidor recusa a exclusão: o projeto volta ao mesmo lugar, a página fica nele e o alerta mostra o motivo', async () => {
  servidorDeProjetos(lista(), (method) => (method === 'DELETE'
    ? Promise.resolve(Response.json({ message: 'Não é possível excluir agora' }, { status: 409 }))
    : undefined));
  await abrirExcluir(2);
  confirmar();
  expect(await screen.findByRole('alert')).toHaveTextContent('Não é possível excluir agora');
  expect(nomesNaLista()).toEqual(['Reforma', 'Viagem', 'Estudos']);
  expect(navigation.push).not.toHaveBeenCalled();
  expect(screen.getByRole('heading', { level: 2, name: 'Viagem' })).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

it('CA-11: falha de rede mostra o aviso genérico e o projeto continua na lista', async () => {
  servidorDeProjetos(lista(), (method) => (method === 'DELETE' ? Promise.reject(new TypeError('Failed to fetch')) : undefined));
  await abrirExcluir(2);
  confirmar();
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível excluir o projeto');
  expect(nomesNaLista()).toEqual(['Reforma', 'Viagem', 'Estudos']);
  expect(navigation.push).not.toHaveBeenCalled();
});
