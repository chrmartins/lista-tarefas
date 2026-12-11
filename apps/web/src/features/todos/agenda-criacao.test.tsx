import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { mudarDia, render } from '../../test-utils';
import { localDate } from './filter-store';
import { TodosPanel } from './todos-panel';

afterEach(() => vi.unstubAllGlobals());

function postedBody(init?: RequestInit): Record<string, string> {
  if (typeof init?.body !== 'string') throw new Error('O corpo do POST deveria ser um texto JSON.');
  return JSON.parse(init.body) as Record<string, string>;
}

it('CA-2: cria com a data aberta ou outra data e importância escolhida, recusando data vazia', async () => {
  const posts: Record<string, string>[] = [];
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method !== 'POST') return Promise.resolve(Response.json([]));
    const body = postedBody(init);
    posts.push(body);
    return Promise.resolve(Response.json({ ...body, id: posts.length, done: false, createdAt: new Date().toISOString() }));
  });

  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  const date = screen.getByLabelText('Data planejada');
  expect(date).toHaveValue(localDate());
  expect(screen.getByLabelText('Importância')).toHaveValue('media');
  mudarDia(1);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  expect(date).toHaveValue(localDate(tomorrow));
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Aberta' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  await waitFor(() => expect(posts).toHaveLength(1));
  expect(posts[0]).toEqual({ title: 'Aberta', plannedDate: localDate(tomorrow), priority: 'media' });
  await waitFor(() => expect(screen.getByLabelText('Nova tarefa')).toHaveValue(''));

  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Outra' } });
  fireEvent.change(date, { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Informe uma data válida.');
  expect(posts).toHaveLength(1);
  fireEvent.change(date, { target: { value: '2026-02-30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Informe uma data válida.');
  expect(posts).toHaveLength(1);
  fireEvent.change(date, { target: { value: '2027-05-04' } });
  fireEvent.change(screen.getByLabelText('Importância'), { target: { value: 'alta' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  await waitFor(() => expect(posts).toHaveLength(2));
  expect(posts[1]).toEqual({ title: 'Outra', plannedDate: '2027-05-04', priority: 'alta' });
});

it('CA-2: bloqueia envio duplicado e permite nova tentativa após falha', async () => {
  let resolve!: (response: Response) => void;
  const pending = new Promise<Response>((done) => { resolve = done; });
  let posts = 0;
  vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method !== 'POST') return Promise.resolve(Response.json([]));
    posts++;
    if (posts === 1) return pending;
    return Promise.resolve(Response.json({ id: 1, title: 'Repetir', done: false, plannedDate: localDate(), priority: 'media', createdAt: new Date().toISOString() }));
  }));
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Repetir' } });
  const button = screen.getByRole('button', { name: 'Adicionar' });
  fireEvent.click(button);
  fireEvent.submit(button.closest('form')!);
  expect(posts).toBe(1);
  expect(button).toBeDisabled();
  await act(async () => resolve(new Response(null, { status: 500 })));
  expect(button).toBeEnabled();
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível adicionar a tarefa');
  fireEvent.click(button);
  await screen.findByRole('checkbox', { name: 'Repetir' });
  expect(posts).toBe(2);
});

it('CA-8: envia a data local selecionada mesmo diferente do dia aberto', async () => {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method !== 'POST') return Promise.resolve(Response.json([]));
    const body = postedBody(init);
    return Promise.resolve(Response.json({ ...body, id: 1, done: false, createdAt: new Date().toISOString() }));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Em outro dia' } });
  fireEvent.change(screen.getByLabelText('Data planejada'), { target: { value: '2027-05-04' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/todos', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ title: 'Em outro dia', plannedDate: '2027-05-04', priority: 'media' }),
  })));
});

it('CA-2: permite escolher importância baixa e envia baixa no POST', async () => {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method !== 'POST') return Promise.resolve(Response.json([]));
    const body = postedBody(init);
    return Promise.resolve(Response.json({ ...body, id: 1, done: false, createdAt: new Date().toISOString() }));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: 'Prioridade baixa' } });
  fireEvent.change(screen.getByLabelText('Importância'), { target: { value: 'baixa' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  expect(await screen.findByRole('checkbox', { name: 'Prioridade baixa' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/todos', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ title: 'Prioridade baixa', plannedDate: localDate(), priority: 'baixa' }),
  }));
  expect(screen.getByLabelText('Importância de Prioridade baixa')).toHaveValue('baixa');
});
