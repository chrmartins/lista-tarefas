import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { KanbanBoard } from '..';

const lane = (id: number, name: string) => ({ id, name, cards: [] });
const tres = { lanes: [lane(1, 'A fazer'), lane(2, 'Fazendo'), lane(3, 'Feito')] };
const dez = { lanes: Array.from({ length: 10 }, (_, i) => lane(i + 1, `Raia ${i + 1}`)) };

type Handler = (body: { name: string }) => Promise<Response>;

/** GET devolve o quadro dado; POST em /lanes passa pelo `post`. */
function mockApi(board: unknown, post: Handler = (body) => Promise.resolve(Response.json({ id: 99, name: body.name }, { status: 201 }))) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return post(JSON.parse(init.body as string) as { name: string });
    return Promise.resolve(Response.json(board));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const posts = (fetchMock: ReturnType<typeof mockApi>) => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');

async function abrirCampo() {
  fireEvent.click(await screen.findByRole('button', { name: /Nova raia/ }));
  return screen.getByRole('textbox', { name: 'Nome da nova raia' });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('CA-6: um nome válido, aparado, aparece no fim na hora e vai ao servidor; o campo fecha', async () => {
  let responder: (response: Response) => void = () => {};
  const fetchMock = mockApi(tres, () => new Promise<Response>((resolve) => { responder = resolve; }));
  render(<KanbanBoard boardId={1} />);
  const campo = await abrirCampo();
  fireEvent.change(campo, { target: { value: '  Revisão  ' } });
  fireEvent.submit(campo.closest('form')!);
  expect(await screen.findByRole('region', { name: 'Revisão' })).toBeInTheDocument();
  expect(screen.getAllByRole('region').map((regiao) => regiao.querySelector('h3')?.textContent)).toEqual(['A fazer', 'Fazendo', 'Feito', 'Revisão']);
  expect(screen.queryByRole('textbox', { name: 'Nome da nova raia' })).not.toBeInTheDocument();
  expect(JSON.parse(posts(fetchMock)[0][1]?.body as string)).toEqual({ name: 'Revisão' });
  await act(async () => { responder(Response.json({ id: 99, name: 'Revisão' }, { status: 201 })); });
  expect(screen.getByRole('region', { name: 'Revisão' })).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('CA-6: Enter no campo cria a raia e Esc cancela sem enviar', async () => {
  const fetchMock = mockApi(tres);
  render(<KanbanBoard boardId={1} />);
  let campo = await abrirCampo();
  fireEvent.change(campo, { target: { value: 'Descartada' } });
  fireEvent.keyDown(campo, { key: 'Escape' });
  expect(screen.queryByRole('textbox', { name: 'Nome da nova raia' })).not.toBeInTheDocument();
  expect(posts(fetchMock)).toHaveLength(0);
  campo = await abrirCampo();
  expect(campo).toHaveValue('');
  fireEvent.change(campo, { target: { value: 'Revisão' } });
  fireEvent.click(screen.getByRole('button', { name: 'Criar' }));
  await waitFor(() => expect(screen.getByRole('region', { name: 'Revisão' })).toBeInTheDocument());
  expect(posts(fetchMock)).toHaveLength(1);
});

it.each([['vazio', ''], ['só espaços', '   ']])('CA-7: nome %s mostra o erro e não envia', async (_nome, valor) => {
  const fetchMock = mockApi(tres);
  render(<KanbanBoard boardId={1} />);
  const campo = await abrirCampo();
  fireEvent.change(campo, { target: { value: valor } });
  fireEvent.submit(campo.closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent('Informe um nome de 1 a 50 caracteres.');
  expect(posts(fetchMock)).toHaveLength(0);
  expect(screen.getAllByRole('region')).toHaveLength(3);
});

it('CA-7: o campo não aceita mais de 50 caracteres', async () => {
  mockApi(tres);
  render(<KanbanBoard boardId={1} />);
  expect(await abrirCampo()).toHaveAttribute('maxlength', '50');
});

it('CA-8: com 10 raias o botão fica desabilitado e o motivo está no texto da tela', async () => {
  mockApi(dez);
  render(<KanbanBoard boardId={1} />);
  const botao = await screen.findByRole('button', { name: /Nova raia/ });
  expect(botao).toBeDisabled();
  expect(screen.getByText('Limite de 10 raias')).toBeVisible();
  expect(botao).toHaveAccessibleDescription('Limite de 10 raias');
});

it('CA-8: com menos de 10 raias o botão está habilitado e sem aviso de limite', async () => {
  mockApi(tres);
  render(<KanbanBoard boardId={1} />);
  expect(await screen.findByRole('button', { name: /Nova raia/ })).toBeEnabled();
  expect(screen.queryByText(/Limite de/)).not.toBeInTheDocument();
});

it.each([
  ['400', () => Promise.resolve(Response.json({ message: 'name é obrigatório e deve ter de 1 a 50 caracteres' }, { status: 400 })), 'name é obrigatório e deve ter de 1 a 50 caracteres'],
  ['409', () => Promise.resolve(Response.json({ message: 'o quadro aceita no máximo 10 raias' }, { status: 409 })), 'o quadro aceita no máximo 10 raias'],
  ['falha de rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Não foi possível criar a raia. Tente novamente.'],
])('CA-9: recusa por %s desfaz a raia, devolve o nome ao campo e mostra o alerta', async (_caso, post, mensagem) => {
  mockApi(tres, post);
  render(<KanbanBoard boardId={1} />);
  const campo = await abrirCampo();
  fireEvent.change(campo, { target: { value: 'Revisão' } });
  fireEvent.submit(campo.closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent(mensagem);
  expect(screen.queryByRole('region', { name: 'Revisão' })).not.toBeInTheDocument();
  expect(screen.getAllByRole('region')).toHaveLength(3);
  expect(screen.getByRole('textbox', { name: 'Nome da nova raia' })).toHaveValue('Revisão');
});

it('CA-10: Enter duas vezes seguidas e clique duplo enviam uma requisição só', async () => {
  const fetchMock = mockApi(tres, () => new Promise<Response>(() => {}));
  render(<KanbanBoard boardId={1} />);
  const campo = await abrirCampo();
  fireEvent.change(campo, { target: { value: 'Revisão' } });
  const form = campo.closest('form')!;
  const botao = within(form).getByRole('button', { name: 'Criar' });
  act(() => {
    fireEvent.submit(form);
    fireEvent.submit(form);
    fireEvent.click(botao);
    fireEvent.click(botao);
  });
  await waitFor(() => expect(posts(fetchMock)).toHaveLength(1));
  expect(screen.getAllByRole('region').filter((regiao) => regiao.querySelector('h3')?.textContent === 'Revisão')).toHaveLength(1);
});

it('CA-13: Esc fecha o campo e o foco volta ao botão "+ Nova raia"', async () => {
  mockApi(tres);
  render(<KanbanBoard boardId={1} />);
  const campo = await abrirCampo();
  fireEvent.keyDown(campo, { key: 'Escape' });
  expect(screen.getByRole('button', { name: /Nova raia/ })).toHaveFocus();
});

it('CA-13: "Cancelar" fecha o campo e o foco volta ao botão "+ Nova raia"', async () => {
  mockApi(tres);
  render(<KanbanBoard boardId={1} />);
  await abrirCampo();
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.getByRole('button', { name: /Nova raia/ })).toHaveFocus();
});

it('CA-13: depois de criar a raia o foco volta ao botão "+ Nova raia"', async () => {
  mockApi(tres);
  render(<KanbanBoard boardId={1} />);
  const campo = await abrirCampo();
  fireEvent.change(campo, { target: { value: 'Revisão' } });
  fireEvent.submit(campo.closest('form')!);
  // A raia otimista troca de id (e de elemento) ao confirmar: espera o foco, não o elemento.
  await waitFor(() => expect(screen.getByRole('button', { name: /Nova raia/ })).toHaveFocus());
  expect(screen.getByRole('region', { name: 'Revisão' })).toBeInTheDocument();
});
