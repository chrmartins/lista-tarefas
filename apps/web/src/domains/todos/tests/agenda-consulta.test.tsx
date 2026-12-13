import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { mudarDia, render } from '@/test-utils';
import { useTodoFilter } from '../estado/filter-store';
import { localDate } from '@/lib/dates';
import { useTodos } from '../dados/use-todos';
import { TodosPanel } from '../todos-panel';

function Observer() {
  const { date, setDate } = useTodoFilter();
  const { todos, status } = useTodos();
  return (
    <>
      <button onClick={() => setDate('2026-03-05')}>Outro dia</button>
      <span>{date}: {status}</span>
      {todos.map((todo) => <p key={todo.id}>{todo.title}</p>)}
    </>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('CA-6: consulta o dia selecionado e ignora resposta antiga fora de ordem', async () => {
  let resolveOld!: (response: Response) => void;
  const old = new Promise<Response>((resolve) => { resolveOld = resolve; });
  const fetchMock = vi.fn((url: string) => {
    if (url.includes('2026-03-05')) {
      return Promise.resolve(Response.json([{ id: 2, title: 'Novo dia', done: false, createdAt: '2026-03-05T12:00:00Z', plannedDate: '2026-03-05', priority: 'alta' }]));
    }
    return old;
  });

  vi.stubGlobal('fetch', fetchMock);
  render(<Observer />);
  expect(fetchMock).toHaveBeenCalledWith(`/api/todos?from=${localDate()}&to=${localDate()}`, expect.anything());
  fireEvent.click(screen.getByRole('button', { name: 'Outro dia' }));
  expect(await screen.findByText('Novo dia')).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/todos?from=2026-03-05&to=2026-03-05', expect.anything());
  await act(async () => resolveOld(Response.json([{ id: 1, title: 'Dia antigo', done: false, createdAt: '2026-03-04T12:00:00Z', plannedDate: '2026-03-04', priority: 'media' }])));
  await waitFor(() => expect(screen.queryByText('Dia antigo')).not.toBeInTheDocument());
  expect(screen.getByText('Novo dia')).toBeInTheDocument();
});

it('CA-6: apresenta carregamento seguido do vazio ao concluir consulta sem dados', async () => {
  let resolve!: (response: Response) => void;
  const pending = new Promise<Response>((done) => { resolve = done; });
  vi.stubGlobal('fetch', vi.fn(() => pending));
  render(<TodosPanel />);
  expect(screen.getByRole('status', { name: 'Carregando tarefas' })).toBeInTheDocument();
  await act(async () => resolve(Response.json([])));
  expect(await screen.findByText('Nenhuma tarefa ainda')).toBeInTheDocument();
  expect(screen.queryByRole('status', { name: 'Carregando tarefas' })).not.toBeInTheDocument();
});

it('CA-6: apresenta erro acessível quando a consulta do dia falha', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 400 }))));
  render(<TodosPanel />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar as tarefas.');
  expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
});

it('CA-6: escolher outro dia no campo abre esse dia; a tarefa criada nele aparece mesmo depois de a consulta falhar', async () => {
  // Quarta-feira fixa: "amanhã" cai na mesma semana (num domingo cairia na seguinte e a consulta se repetiria).
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-09T12:00:00'));
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = localDate(tomorrowDate);
  const created = { id: 17, title: 'Tarefa de amanhã', done: false, createdAt: new Date().toISOString(), plannedDate: tomorrow, priority: 'media' };
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return Promise.resolve(Response.json(created));
    if (init?.method === 'PATCH') return Promise.resolve(Response.json({ ...created, priority: 'alta' }));
    if (url.includes(`from=${tomorrow}`)) return Promise.resolve(new Response(null, { status: 400 }));
    return Promise.resolve(Response.json([]));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  fireEvent.change(screen.getByLabelText('Data planejada'), { target: { value: tomorrow } });
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar as tarefas.');
  expect(fetchMock.mock.calls.filter(([url]) => url.includes(`from=${tomorrow}`))).toHaveLength(1);

  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: created.title } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  expect(await screen.findByRole('checkbox', { name: created.title })).toBeInTheDocument();
  // Regra do dia aberto: uma criação confirmada tira o aviso de carga (ver todos-ajustes).
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());

  fireEvent.change(screen.getByLabelText(`Importância de ${created.title}`), { target: { value: 'alta' } });
  await waitFor(() => expect(screen.getByLabelText(`Importância de ${created.title}`)).toHaveValue('alta'));

  fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
  mudarDia(1);
  expect(await screen.findByRole('checkbox', { name: created.title })).toBeInTheDocument();
  expect(screen.getByLabelText(`Importância de ${created.title}`)).toHaveValue('alta');
  expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
});

it('CA-6: voltar pelo campo a um dia cuja consulta falhou mostra o aviso; criar nele mostra a tarefa', async () => {
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = localDate(tomorrowDate);
  const created = { id: 18, title: 'Tarefa após erro', done: false, createdAt: new Date().toISOString(), plannedDate: tomorrow, priority: 'media' };
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return Promise.resolve(Response.json(created));
    if (url.includes(`from=${tomorrow}`)) return Promise.resolve(new Response(null, { status: 400 }));
    return Promise.resolve(Response.json([]));
  }));
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  mudarDia(1);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar as tarefas.');
  fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
  await screen.findByText('Nenhuma tarefa ainda');
  fireEvent.change(screen.getByLabelText('Data planejada'), { target: { value: tomorrow } });
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar as tarefas.');
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: created.title } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  expect(await screen.findByRole('checkbox', { name: created.title })).toBeInTheDocument();
  expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
});

it('CA-6: duas criações num dia cuja consulta falha depois do POST mantêm as duas tarefas', async () => {
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = localDate(tomorrowDate);
  const first = { id: 21, title: 'Primeira confirmada', done: false, createdAt: new Date().toISOString(), plannedDate: tomorrow, priority: 'media' };
  const second = { ...first, id: 22, title: 'Segunda confirmada' };
  let resolvePost!: (response: Response) => void;
  let resolveGet!: (response: Response) => void;
  const pendingPost = new Promise<Response>((resolve) => { resolvePost = resolve; });
  const pendingGet = new Promise<Response>((resolve) => { resolveGet = resolve; });
  let posts = 0;
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return ++posts === 1 ? pendingPost : Promise.resolve(Response.json(second));
    if (url.includes(`from=${tomorrow}`)) return pendingGet;
    return Promise.resolve(Response.json([]));
  }));
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  fireEvent.change(screen.getByLabelText('Data planejada'), { target: { value: tomorrow } });
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: first.title } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  await act(async () => resolvePost(Response.json(first)));
  await act(async () => resolveGet(new Response(null, { status: 400 })));
  expect(await screen.findByRole('checkbox', { name: first.title })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
  fireEvent.change(screen.getByLabelText('Data planejada'), { target: { value: tomorrow } });
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: second.title } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  await waitFor(() => expect(screen.getByLabelText('Nova tarefa')).toHaveValue(''));
  expect(screen.getByRole('checkbox', { name: first.title })).toBeInTheDocument();
  expect(await screen.findByRole('checkbox', { name: second.title })).toBeInTheDocument();
  expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
});

it.each([false, true])('CA-6: reconcilia tarefa de dia não consultado com GET que %s a inclui', async (included) => {
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = localDate(tomorrowDate);
  const created = { id: 17, title: 'Tarefa confirmada', done: false, createdAt: new Date().toISOString(), plannedDate: tomorrow, priority: 'media' };
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return Promise.resolve(Response.json(created));
    if (url.includes(`from=${tomorrow}`)) return Promise.resolve(Response.json(included ? [created] : []));
    return Promise.resolve(Response.json([]));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<TodosPanel />);
  await screen.findByText('Nenhuma tarefa ainda');
  fireEvent.change(screen.getByLabelText('Nova tarefa'), { target: { value: created.title } });
  fireEvent.change(screen.getByLabelText('Data planejada'), { target: { value: tomorrow } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
  await waitFor(() => expect(screen.getByLabelText('Nova tarefa')).toHaveValue(''));
  // Escolher a data no campo já abriu esse dia.
  expect(await screen.findByRole('checkbox', { name: created.title })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('status', { name: 'Carregando tarefas' })).not.toBeInTheDocument());
  expect(screen.getAllByRole('checkbox', { name: created.title })).toHaveLength(1);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
});
