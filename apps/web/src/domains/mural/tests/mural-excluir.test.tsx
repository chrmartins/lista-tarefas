import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { adiada, nota, novoRecado, recado, servidorDoMural } from './mural-api';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const aviso = () => screen.queryByText('Recado excluído.')?.closest<HTMLElement>('[role="status"]') ?? null;
const desfazer = () => within(aviso()!).getByRole('button', { name: 'Desfazer' });

const pelaBarra = async (texto: string) => {
  fireEvent.click(screen.getByRole('button', { name: texto }));
  const barra = await screen.findByRole('toolbar', { name: 'Edição do recado' });
  fireEvent.click(within(barra).getByRole('button', { name: 'Excluir' }));
};
const peloMenu = async (texto: string) => {
  fireEvent.click(within(recado(texto)).getByRole('button', { name: 'Ações do recado' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }));
};

it.each([['barra', pelaBarra], ['menu', peloMenu]])('CA-8: Excluir pela %s some com o recado antes da resposta, manda DELETE, mostra o aviso e foca "+ Novo recado"', async (_, excluir) => {
  const resposta = adiada();
  const api = servidorDoMural([nota(1, 'Ligar'), nota(2, 'Outro')], (escrita) => (escrita.method === 'DELETE' ? resposta.promessa : undefined));
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  await excluir('Ligar');

  await waitFor(() => expect(screen.queryByRole('article', { name: 'Ligar' })).not.toBeInTheDocument());
  expect(api.writes).toEqual([{ method: 'DELETE', url: '/api/notes/1', body: undefined }]);
  expect(aviso()).toHaveTextContent('Recado excluído.');
  expect(desfazer()).toBeInTheDocument();
  expect(novoRecado()).toHaveFocus();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await act(async () => resposta.soltar(new Response(null, { status: 204 })));
});

it('CA-8: o aviso some em 8 s', async () => {
  servidorDoMural([nota(1, 'Ligar')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  await peloMenu('Ligar');
  await waitFor(() => expect(aviso()).not.toBeNull());
  await act(async () => {});
  act(() => { vi.advanceTimersByTime(7900); });
  expect(aviso()).not.toBeNull();
  await act(async () => { vi.advanceTimersByTime(200); });
  expect(aviso()).toBeNull();
});

it('CA-8: hover e foco no aviso pausam o relógio, e ao sair ele recomeça 8 s', async () => {
  servidorDoMural([nota(1, 'Ligar')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  await peloMenu('Ligar');
  await waitFor(() => expect(aviso()).not.toBeNull());
  await act(async () => {});

  fireEvent.mouseEnter(aviso()!);
  await act(async () => { vi.advanceTimersByTime(20_000); });
  expect(aviso()).not.toBeNull();
  fireEvent.mouseLeave(aviso()!);
  await act(async () => {});
  act(() => { vi.advanceTimersByTime(7900); });
  expect(aviso()).not.toBeNull();

  fireEvent.focus(desfazer());
  await act(async () => { vi.advanceTimersByTime(10_000); });
  expect(aviso()).not.toBeNull();
  fireEvent.blur(desfazer());
  await act(async () => {});
  act(() => { vi.advanceTimersByTime(7900); });
  expect(aviso()).not.toBeNull();
  await act(async () => { vi.advanceTimersByTime(200); });
  expect(aviso()).toBeNull();
});

it('CA-8: com hover o aviso some de qualquer jeito 50 s depois da exclusão', async () => {
  servidorDoMural([nota(1, 'Ligar')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  await peloMenu('Ligar');
  await waitFor(() => expect(aviso()).not.toBeNull());
  await act(async () => {});
  fireEvent.mouseEnter(aviso()!);
  await act(async () => {});
  act(() => { vi.advanceTimersByTime(49_900); });
  expect(aviso()).not.toBeNull();
  await act(async () => { vi.advanceTimersByTime(200); });
  expect(aviso()).toBeNull();
});

it('CA-8: uma nova exclusão substitui o aviso (um só, para o último recado)', async () => {
  const api = servidorDoMural([nota(1, 'Ligar'), nota(2, 'Outro')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  await peloMenu('Ligar');
  await waitFor(() => expect(aviso()).not.toBeNull());
  await act(async () => {});
  act(() => { vi.advanceTimersByTime(6000); });
  await peloMenu('Outro');
  await waitFor(() => expect(screen.queryByRole('article', { name: 'Outro' })).not.toBeInTheDocument());
  expect(screen.getAllByText('Recado excluído.')).toHaveLength(1);
  // O relógio recomeçou com a exclusão nova.
  await act(async () => {});
  act(() => { vi.advanceTimersByTime(7000); });
  expect(aviso()).not.toBeNull();
  fireEvent.click(desfazer());
  expect(await screen.findByRole('article', { name: 'Outro' })).toBeInTheDocument();
  expect(screen.queryByRole('article', { name: 'Ligar' })).not.toBeInTheDocument();
  expect(api.writes.at(-1)).toMatchObject({ method: 'POST', url: '/api/notes/2/restore' });
});

it('CA-9: Desfazer traz o recado de volta com a mesma posição, tamanho, cor e camada, tira o aviso e foca o ⋯ dele', async () => {
  servidorDoMural([nota(1, 'Ligar', 'menta', { x: 30.5, y: 12, width: 20, height: 18, z: 7, position: 0 }), nota(2, 'Outro', 'rosa', { position: 1 })]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  await peloMenu('Ligar');
  await waitFor(() => expect(aviso()).not.toBeNull());
  fireEvent.click(desfazer());

  const volta = await screen.findByRole('article', { name: 'Ligar' });
  expect(volta).toHaveAttribute('data-color', 'menta');
  expect(volta.style.getPropertyValue('--note-x')).toBe('30.5rem');
  expect(volta.style.getPropertyValue('--note-y')).toBe('12rem');
  expect(volta.style.getPropertyValue('--note-w')).toBe('20rem');
  expect(volta.style.getPropertyValue('--note-h')).toBe('18rem');
  expect(volta.style.zIndex).toBe('7');
  // Na ordem da grade (`position`), antes do outro.
  expect(screen.getAllByRole('article').map((a) => a.textContent)).toEqual([expect.stringContaining('Ligar'), expect.stringContaining('Outro')]);
  await waitFor(() => expect(aviso()).toBeNull());
  await waitFor(() => expect(within(volta).getByRole('button', { name: 'Ações do recado' })).toHaveFocus());
});

it.each([
  ['500', () => Promise.resolve(new Response('{}', { status: 500 }))],
  ['rede', () => Promise.reject(new TypeError('Failed to fetch'))],
])('CA-9: Desfazer com %s mostra o alerta no aviso e mantém o "Desfazer"', async (_, falha) => {
  servidorDoMural([nota(1, 'Ligar')], (escrita) => (escrita.url.endsWith('/restore') ? falha() : undefined));
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  await peloMenu('Ligar');
  await waitFor(() => expect(aviso()).not.toBeNull());
  fireEvent.click(desfazer());

  const alerta = await within(aviso()!).findByRole('alert');
  expect(alerta).toHaveTextContent('Não foi possível desfazer a exclusão. Tente novamente.');
  expect(desfazer()).toBeInTheDocument();
  expect(desfazer()).not.toHaveAttribute('aria-disabled');
  expect(screen.queryByRole('article', { name: 'Ligar' })).not.toBeInTheDocument();
});

it('CA-9: Desfazer recusado com 410 mostra o motivo no aviso e encerra o Desfazer', async () => {
  servidorDoMural([nota(1, 'Ligar')], (escrita) => (escrita.url.endsWith('/restore')
    ? Promise.resolve(Response.json({ message: 'O prazo para desfazer a exclusão acabou.' }, { status: 410 }))
    : undefined));
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  await peloMenu('Ligar');
  await waitFor(() => expect(aviso()).not.toBeNull());
  fireEvent.click(desfazer());

  const alerta = await within(aviso()!).findByRole('alert');
  expect(alerta).toHaveTextContent('O prazo para desfazer a exclusão acabou.');
  expect(within(aviso()!).queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
  expect(screen.queryByRole('article', { name: 'Ligar' })).not.toBeInTheDocument();
});
