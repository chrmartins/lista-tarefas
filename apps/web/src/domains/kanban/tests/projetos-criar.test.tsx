import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanInicio, ProjectList, QuadroDoProjeto } from '..';
import { abrirKanban, campoNovoProjeto, escritas, JA_EXISTE, nomesNaLista, projeto, servidorDeProjetos } from './projetos-api';

const navigation = vi.hoisted(() => ({ pathname: '/kanban/1', push: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push, replace: vi.fn() }),
  usePathname: () => navigation.pathname,
}));

beforeEach(() => {
  navigation.pathname = '/kanban/1';
  navigation.push.mockImplementation((href: string) => {
    navigation.pathname = href;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  navigation.push.mockReset();
});

const lista = () => [projeto(1, 'Reforma', 3), projeto(2, 'Viagem')];
const enviar = () => fireEvent.submit(campoNovoProjeto().closest('form')!);
const digitar = (texto: string) => fireEvent.change(campoNovoProjeto(), { target: { value: texto } });

async function abrirCampo() {
  await screen.findByRole('button', { name: 'Kanban' });
  abrirKanban();
  fireEvent.click(await screen.findByRole('menuitem', { name: '+ Novo projeto' }));
  await waitFor(() => expect(campoNovoProjeto()).toHaveFocus());
  return campoNovoProjeto();
}

it('CA-1: "+ Novo projeto" abre o diálogo com foco e limite de 50; Esc fecha sem criar e o foco volta ao "Kanban"', async () => {
  const api = servidorDeProjetos(lista());
  render(<ProjectList />);
  const campo = await abrirCampo();
  expect(campo).toHaveAttribute('maxlength', '50');
  expect(campo).toHaveAttribute('placeholder', 'Nome do projeto');
  digitar('Rascunho');
  fireEvent.keyDown(campo, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument());
  await waitFor(() => expect(screen.getByRole('button', { name: 'Kanban' })).toHaveFocus());
  expect(escritas(api)).toEqual([]);
  // reabrir começa vazio
  expect(await abrirCampo()).toHaveValue('');
});

it.each(['', '   '])('CA-2: nome vazio (%j) mostra "Dê um nome ao projeto" e não envia', async (texto) => {
  const api = servidorDeProjetos(lista());
  render(<ProjectList />);
  await abrirCampo();
  digitar(texto);
  enviar();
  expect(await screen.findByRole('alert')).toHaveTextContent('Dê um nome ao projeto');
  expect(campoNovoProjeto()).toHaveAttribute('aria-invalid', 'true');
  expect(escritas(api)).toEqual([]);
  expect(navigation.push).not.toHaveBeenCalled();
});

it('CA-2: nome repetido (outra caixa, espaços nas pontas) mostra a recusa do servidor e não cria', async () => {
  const api = servidorDeProjetos(lista());
  render(<ProjectList />);
  await abrirCampo();
  digitar('  reforma ');
  enviar();
  expect(await screen.findByRole('alert')).toHaveTextContent(JA_EXISTE);
  expect(escritas(api)).toEqual([{ method: 'POST', url: '/api/kanban/boards', body: { name: 'reforma' } }]);
  expect(campoNovoProjeto()).toHaveValue('  reforma ');
  expect(nomesNaLista()).toEqual(['Reforma', 'Viagem']);
  expect(navigation.push).not.toHaveBeenCalled();
});

it('CA-3: Enter cria com o nome aparado, navega ao projeto novo, fecha o campo, seleciona o item e leva o foco ao título', async () => {
  const api = servidorDeProjetos(lista());
  const aoCriar = vi.fn();
  const { rerender } = render(<><ProjectList onCreated={aoCriar} /><QuadroDoProjeto id="1" /></>);
  await abrirCampo();
  digitar('  Mudança  ');
  enviar();
  await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/kanban/100'));
  expect(escritas(api)).toEqual([{ method: 'POST', url: '/api/kanban/boards', body: { name: 'Mudança' } }]);
  expect(aoCriar).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument());
  abrirKanban();
  const novo = await screen.findByRole('menuitem', { name: /Mudança/ });
  expect(novo).toHaveAttribute('href', '/kanban/100');
  fireEvent.keyDown(novo, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  // a navegação do Next troca o quadro: o do projeto novo cumpre o pedido de foco no título
  rerender(<><ProjectList onCreated={aoCriar} /><QuadroDoProjeto id="100" /></>);
  await screen.findByRole('region', { name: 'A fazer' });
  await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Mudança' })).toHaveFocus());
  abrirKanban();
  expect(await screen.findByRole('menuitem', { name: /Mudança/ })).toHaveAttribute('aria-current', 'page');
});

it('CA-4: Enter de novo durante o envio cria um projeto só', async () => {
  let responder!: () => void;
  const api = servidorDeProjetos(lista(), (method, url) => (method === 'POST' && url === '/api/kanban/boards'
    ? new Promise<Response>((resolve) => { responder = () => resolve(Response.json(projeto(100, 'Lento'), { status: 201 })); })
    : undefined));
  render(<ProjectList />);
  await abrirCampo();
  digitar('Lento');
  enviar();
  enviar();
  enviar();
  expect(escritas(api)).toHaveLength(1);
  await act(async () => { responder(); });
  await waitFor(() => expect(navigation.push).toHaveBeenCalledTimes(1));
  expect(escritas(api)).toHaveLength(1);
});

it.each([
  ['500', () => Promise.resolve(new Response('{}', { status: 500 }))],
  ['rede', () => Promise.reject(new TypeError('Failed to fetch'))],
])('CA-4: falha do servidor (%s) mantém o campo com o texto e avisa que não foi possível criar', async (_nome, falha) => {
  let falhar = true;
  const api = servidorDeProjetos(lista(), (method, url) => (falhar && method === 'POST' && url === '/api/kanban/boards' ? falha() : undefined));
  render(<ProjectList />);
  await abrirCampo();
  digitar('Mudança');
  enviar();
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível criar o projeto');
  expect(campoNovoProjeto()).toHaveValue('Mudança');
  expect(nomesNaLista()).toEqual(['Reforma', 'Viagem']);
  expect(navigation.push).not.toHaveBeenCalled();
  // o envio destravou: a segunda tentativa cria
  falhar = false;
  enviar();
  await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/kanban/100'));
  expect(escritas(api)).toHaveLength(2);
});

it('CA-12: "Novo projeto" do estado vazio abre o diálogo com o foco no campo', async () => {
  servidorDeProjetos([]);
  navigation.pathname = '/kanban';
  render(<><ProjectList /><KanbanInicio /></>);
  const botao = await screen.findByRole('button', { name: 'Novo projeto' });
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  fireEvent.click(botao);
  await waitFor(() => expect(campoNovoProjeto()).toHaveFocus());
});
