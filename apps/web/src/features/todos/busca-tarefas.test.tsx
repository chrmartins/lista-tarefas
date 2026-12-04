import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { botaoFiltro, campoImportancia, campoMes, render } from '../../test-utils';
import { TodosPanel } from './todos-panel';

const SEARCH_ERROR = 'Não foi possível buscar as tarefas. Tente novamente.';

function todo(id: number, title: string, options: Partial<Todo> = {}): Todo {
  return { id, title, done: false, createdAt: `2026-01-02T12:00:0${id % 10}.000Z`, plannedDate: '2026-03-10', priority: 'media', ...options };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => (resolve = res));
  return { promise, resolve };
}

type SearchHandler = (url: URL, init: RequestInit | undefined, n: number) => Promise<Response>;

/** Agenda em memória (GET por intervalo) e busca simulada pelo teste: só se simula o que está fora do componente (a rede). */
function api(search: SearchHandler, agenda: Todo[] = []) {
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (url.pathname === '/api/todos/search') return search(url, init, searchCalls().length);
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    return Promise.resolve(Response.json(from && to ? agenda.filter((item) => item.plannedDate >= from && item.plannedDate <= to) : agenda));
  });
  const searchCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/todos/search'));
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, searchCalls };
}

const ok = (items: Todo[], total = items.length) => Promise.resolve(Response.json({ items, total }));
const campo = () => screen.getByLabelText('Buscar tarefas') as HTMLInputElement;
const digitar = (texto: string) => fireEvent.change(campo(), { target: { value: texto } });
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const params = (call: readonly unknown[]) => new URL(String(call[0]), 'http://localhost').searchParams;
const resultados = () => screen.queryByRole('list', { name: 'Resultados da busca' });
const linhas = () => within(screen.getByRole('list', { name: 'Resultados da busca' })).getAllByRole('listitem').map((item) => item.textContent);

/** Relógio falso só para timeouts; o tempo real continua correndo para o waitFor e o react-query. */
function fakeClock() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
}

/** Digita e espera os 300 ms, deixando o pedido sair. */
async function buscar(texto: string) {
  digitar(texto);
  await act(async () => {});
  advance(300);
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('CA-1: um único GET sai 300 ms depois da última tecla, com o texto aparado e codificado; "Buscando…" enquanto espera e consulta', async () => {
  fakeClock();
  const pending = deferred<Response>();
  const { searchCalls } = api(() => pending.promise);
  render(<TodosPanel />);
  await act(async () => {});

  // A primeira consulta por role é lenta: paga o custo antes de digitar, para o relógio falso não andar no meio.
  screen.queryByRole('status', { name: '' });
  digitar('a');
  digitar('  ação ');
  expect(screen.getByRole('status', { name: '' })).toHaveTextContent('Buscando…');
  // Sem await: esperar o act deixaria o relógio real andar e disparar o timer antes da conferência.
  advance(299);
  expect(searchCalls()).toHaveLength(0);
  advance(1);
  await waitFor(() => expect(searchCalls()).toHaveLength(1));
  expect(String(searchCalls()[0][0])).toBe('/api/todos/search?q=a%C3%A7%C3%A3o');
  expect(screen.getByText('Buscando…')).toBeInTheDocument();
  expect(resultados()).not.toBeInTheDocument();

  pending.resolve(Response.json({ items: [todo(1, 'Ação feita')], total: 1 }));
  expect(await screen.findByRole('list', { name: 'Resultados da busca' })).toBeInTheDocument();
  expect(screen.queryByText('Buscando…')).not.toBeInTheDocument();
});

it('CA-1: Enter envia na hora, sem esperar os 300 ms', async () => {
  fakeClock();
  const { searchCalls } = api(() => ok([todo(1, 'Pagar conta')]));
  render(<TodosPanel />);
  await act(async () => {});

  digitar('conta');
  expect(searchCalls()).toHaveLength(0);
  fireEvent.keyDown(campo(), { key: 'Enter' });
  await waitFor(() => expect(searchCalls()).toHaveLength(1));
  advance(1000);
  expect(searchCalls()).toHaveLength(1);
  expect(await screen.findByRole('list', { name: 'Resultados da busca' })).toBeInTheDocument();
});

it('CA-1: texto vazio ou só com espaços não faz pedido e mantém a agenda', async () => {
  fakeClock();
  const { searchCalls } = api(() => ok([]));
  render(<TodosPanel />);
  await act(async () => {});

  digitar('   ');
  fireEvent.keyDown(campo(), { key: 'Enter' });
  advance(1000);
  expect(searchCalls()).toHaveLength(0);
  expect(screen.queryByText('Buscando…')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Nova tarefa')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Minha lista' })).toBeInTheDocument();
});

it('CA-2: uma linha por tarefa na ordem da API, só leitura, e a agenda sai da tela', async () => {
  fakeClock();
  const itens = [
    todo(3, 'Revisar contrato', { plannedDate: '2026-05-20', priority: 'alta' }),
    todo(2, 'Enviar relatório', { plannedDate: '2026-03-10', priority: 'baixa', done: true }),
    todo(1, 'Ligar para o banco', { plannedDate: '2026-01-05', priority: 'media' }),
  ];
  api(() => ok(itens), [todo(9, 'Da agenda', { plannedDate: new Date().toISOString().slice(0, 10) })]);
  render(<TodosPanel />);
  await act(async () => {});
  expect(screen.getByRole('heading', { name: 'Minha lista' })).toBeInTheDocument();

  await buscar('o');
  const lista = await screen.findByRole('list', { name: 'Resultados da busca' });
  expect(linhas()).toEqual([
    'Revisar contrato20/05/2026▲ Alta',
    'Enviar relatório10/03/2026BaixaConcluída',
    'Ligar para o banco05/01/2026Média',
  ]);
  expect(within(lista).getAllByRole('button')).toHaveLength(3);
  for (const proibido of [() => within(lista).queryAllByRole('checkbox'), () => within(lista).queryAllByRole('combobox'), () => within(lista).queryAllByRole('button', { name: /Detalhes|Excluir/ })]) {
    expect(proibido()).toHaveLength(0);
  }
  expect(screen.queryByLabelText('Nova tarefa')).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Minha lista' })).not.toBeInTheDocument();
  expect(screen.queryByRole('group', { name: 'Calendário de dezembro de 2026' })).not.toBeInTheDocument();
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  expect(screen.queryByRole('list', { name: 'Tarefas' })).not.toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Visão da agenda' })).toBeInTheDocument();
});

it('CA-3: escolher status e importância pede de novo com os parâmetros, sem refiltrar no cliente, e o menu fica à vista com zero resultados', async () => {
  fakeClock();
  // O mock devolve uma tarefa concluída e de baixa importância mesmo com filtros que a esconderiam na agenda.
  const { searchCalls } = api((url) => ok(url.searchParams.get('priority') === 'baixa' && url.searchParams.get('status') === 'pendentes'
    ? []
    : [todo(1, 'Concluída baixa', { done: true, priority: 'baixa' })]));
  render(<TodosPanel />);
  await act(async () => {});
  await buscar('tar');
  await screen.findByRole('list', { name: 'Resultados da busca' });
  expect(searchCalls()).toHaveLength(1);
  expect(params(searchCalls()[0]).has('status')).toBe(false);
  expect(params(searchCalls()[0]).has('priority')).toBe(false);

  fireEvent.click(botaoFiltro('Pendentes'));
  await waitFor(() => expect(searchCalls()).toHaveLength(2));
  expect(params(searchCalls()[1]).get('status')).toBe('pendentes');
  expect(params(searchCalls()[1]).has('priority')).toBe(false);
  expect(await screen.findByText('Concluída baixa')).toBeInTheDocument();

  fireEvent.change(campoImportancia(), { target: { value: 'alta' } });
  await waitFor(() => expect(searchCalls()).toHaveLength(3));
  expect(params(searchCalls()[2]).get('status')).toBe('pendentes');
  expect(params(searchCalls()[2]).get('priority')).toBe('alta');
  expect(await screen.findByText('Concluída baixa')).toBeInTheDocument();

  fireEvent.change(campoImportancia(), { target: { value: 'baixa' } });
  expect(await screen.findByText('Nenhuma tarefa encontrada para «tar»')).toBeInTheDocument();
  expect(screen.getByText('Há filtros ativos: experimente outra opção em Filtros.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Filtros (2 ativos)' })).toBeInTheDocument();

  fireEvent.click(botaoFiltro('Todas'));
  await waitFor(() => expect(searchCalls()).toHaveLength(5));
  expect(params(searchCalls()[4]).has('status')).toBe(false);
  expect(params(searchCalls()[4]).get('priority')).toBe('baixa');
  fireEvent.change(campoImportancia(), { target: { value: 'Todas' } });
  await waitFor(() => expect(searchCalls()).toHaveLength(6));
  expect(params(searchCalls()[5]).has('priority')).toBe(false);
  expect(await screen.findByRole('list', { name: 'Resultados da busca' })).toBeInTheDocument();
  expect(screen.queryByText('Há filtros ativos: experimente outra opção em Filtros.')).not.toBeInTheDocument();
});

it('CA-4: o contador mostra "N resultados", "1 resultado" e "mostrando 50 de N" sobre o total do servidor', async () => {
  fakeClock();
  const itens = (n: number) => Array.from({ length: n }, (_, index) => todo(index + 1, `Item ${index + 1}`));
  api((url) => {
    const q = url.searchParams.get('q');
    if (q === 'um') return ok(itens(1));
    if (q === 'tres') return ok(itens(3));
    if (q === 'mil') return ok(itens(50), 1284);
    // Com o filtro, o servidor devolve o total já filtrado.
    return ok(itens(50), url.searchParams.get('status') === 'pendentes' ? 51 : 53);
  });
  render(<TodosPanel />);
  await act(async () => {});

  await buscar('um');
  expect(await screen.findByText('1 resultado')).toHaveAttribute('role', 'status');
  await buscar('tres');
  expect(await screen.findByText('3 resultados')).toHaveAttribute('role', 'status');
  await buscar('mil');
  expect(await screen.findByText('mostrando 50 de 1.284')).toBeInTheDocument();
  await buscar('mais');
  expect(await screen.findByText('mostrando 50 de 53')).toBeInTheDocument();
  fireEvent.click(botaoFiltro('Pendentes'));
  expect(await screen.findByText('mostrando 50 de 51')).toBeInTheDocument();
});

it('CA-5: sem correspondência mostra a mensagem com o texto aparado', async () => {
  fakeClock();
  api(() => ok([]));
  render(<TodosPanel />);
  await act(async () => {});
  await buscar('  nada aqui ');
  expect(await screen.findByText('Nenhuma tarefa encontrada para «nada aqui»')).toBeInTheDocument();
  expect(screen.queryByText(/Há filtros ativos/)).not.toBeInTheDocument();
  expect(resultados()).not.toBeInTheDocument();
});

it.each([
  ['500', () => Promise.resolve(new Response('erro', { status: 500 }))],
  ['400', () => Promise.resolve(Response.json({ message: 'q inválido' }, { status: 400 }))],
  ['erro de rede', () => Promise.reject(new TypeError('Failed to fetch'))],
  ['corpo inválido', () => Promise.resolve(Response.json({ foo: 1 }))],
])('CA-5: falha da API (%s) mostra o alerta e mantém o texto digitado', async (_nome, falha) => {
  fakeClock();
  api(falha);
  render(<TodosPanel />);
  await act(async () => {});
  await buscar('quebra');
  expect(await screen.findByRole('alert', { name: '' })).toHaveTextContent(SEARCH_ERROR);
  expect(campo().value).toBe('quebra');
  expect(resultados()).not.toBeInTheDocument();
});

it('CA-5: Enter, mudar o texto e mudar o filtro fazem novo pedido e a lista nova substitui o alerta', async () => {
  fakeClock();
  let falhando = true;
  const { searchCalls } = api((url) => falhando && url.searchParams.get('q') !== 'outro'
    ? Promise.resolve(new Response('erro', { status: 500 }))
    : ok([todo(1, `Achou ${url.searchParams.get('q')}`)]));
  render(<TodosPanel />);
  await act(async () => {});

  await buscar('falha');
  expect(await screen.findByText(SEARCH_ERROR)).toBeInTheDocument();
  expect(searchCalls()).toHaveLength(1);
  falhando = false;
  fireEvent.keyDown(campo(), { key: 'Enter' });
  await waitFor(() => expect(searchCalls()).toHaveLength(2));
  expect(await screen.findByText('Achou falha')).toBeInTheDocument();
  expect(screen.queryByText(SEARCH_ERROR)).not.toBeInTheDocument();

  falhando = true;
  await buscar('de novo');
  expect(await screen.findByText(SEARCH_ERROR)).toBeInTheDocument();
  await buscar('outro');
  expect(await screen.findByText('Achou outro')).toBeInTheDocument();
  expect(screen.queryByText(SEARCH_ERROR)).not.toBeInTheDocument();

  await buscar('de novo');
  expect(await screen.findByText(SEARCH_ERROR)).toBeInTheDocument();
  falhando = false;
  fireEvent.click(botaoFiltro('Concluídas'));
  expect(await screen.findByText('Achou de novo')).toBeInTheDocument();
  expect(screen.queryByText(SEARCH_ERROR)).not.toBeInTheDocument();
  expect(campo().value).toBe('de novo');
});

it('CA-6: com "ab" e "abc" em voo, a resposta do mais novo vence e a do mais velho não a sobrescreve; o antigo é cancelado', async () => {
  fakeClock();
  const respostas = new Map<string, ReturnType<typeof deferred<Response>>>();
  const sinais = new Map<string, AbortSignal | null | undefined>();
  api((url, init) => {
    const chave = `${url.searchParams.get('q')}|${url.searchParams.get('status')}`;
    const resposta = deferred<Response>();
    respostas.set(chave, resposta);
    sinais.set(chave, init?.signal);
    return resposta.promise;
  });
  render(<TodosPanel />);
  await act(async () => {});

  await buscar('ab');
  await waitFor(() => expect(respostas.has('ab|null')).toBe(true));
  await buscar('abc');
  await waitFor(() => expect(respostas.has('abc|null')).toBe(true));
  expect(sinais.get('ab|null')?.aborted).toBe(true);

  respostas.get('abc|null')!.resolve(Response.json({ items: [todo(2, 'Resposta de abc')], total: 1 }));
  expect(await screen.findByText('Resposta de abc')).toBeInTheDocument();
  respostas.get('ab|null')!.resolve(Response.json({ items: [todo(1, 'Resposta de ab')], total: 1 }));
  await act(async () => {});
  advance(50);
  expect(screen.queryByText('Resposta de ab')).not.toBeInTheDocument();
  expect(screen.getByText('Resposta de abc')).toBeInTheDocument();

  // Mesma ideia trocando o filtro com um pedido em voo.
  await buscar('xy');
  await waitFor(() => expect(respostas.has('xy|null')).toBe(true));
  fireEvent.click(botaoFiltro('Pendentes'));
  await waitFor(() => expect(respostas.has('xy|pendentes')).toBe(true));
  expect(sinais.get('xy|null')?.aborted).toBe(true);
  respostas.get('xy|pendentes')!.resolve(Response.json({ items: [todo(4, 'Com filtro')], total: 1 }));
  expect(await screen.findByText('Com filtro')).toBeInTheDocument();
  respostas.get('xy|null')!.resolve(Response.json({ items: [todo(3, 'Sem filtro')], total: 1 }));
  await act(async () => {});
  advance(50);
  expect(screen.queryByText('Sem filtro')).not.toBeInTheDocument();
  expect(screen.getByText('Com filtro')).toBeInTheDocument();
});

it('CA-7: o "×" limpa o campo, volta à agenda no mesmo dia e na mesma visão e devolve o foco ao campo', async () => {
  fakeClock();
  api(() => ok([todo(1, 'Resultado')]));
  render(<TodosPanel />);
  await act(async () => {});
  fireEvent.click(screen.getByRole('button', { name: 'Semana' }));
  const dia = (screen.getByLabelText('Data planejada') as HTMLInputElement).value;

  await buscar('res');
  await screen.findByRole('list', { name: 'Resultados da busca' });
  fireEvent.click(screen.getByRole('button', { name: 'Limpar busca' }));
  expect(campo().value).toBe('');
  expect(campo()).toHaveFocus();
  expect(resultados()).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Semana' })).toHaveAttribute('aria-pressed', 'true');
  expect((screen.getByLabelText('Data planejada') as HTMLInputElement).value).toBe(dia);
  expect(screen.queryByRole('button', { name: 'Limpar busca' })).not.toBeInTheDocument();
});

it('CA-7: Esc no campo limpa e volta à agenda do mesmo dia, com o foco no campo', async () => {
  fakeClock();
  api(() => ok([todo(1, 'Resultado')]));
  render(<TodosPanel />);
  await act(async () => {});
  const dia = (screen.getByLabelText('Data planejada') as HTMLInputElement).value;

  await buscar('res');
  await screen.findByRole('list', { name: 'Resultados da busca' });
  campo().focus();
  fireEvent.keyDown(campo(), { key: 'Escape' });
  expect(campo().value).toBe('');
  expect(campo()).toHaveFocus();
  expect(resultados()).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Dia' })).toHaveAttribute('aria-pressed', 'true');
  expect((screen.getByLabelText('Data planejada') as HTMLInputElement).value).toBe(dia);
});

it('CA-7: escolher Semana, Mês ou um mês em "Mês e ano" limpa o campo e abre a visão escolhida', async () => {
  fakeClock();
  api(() => ok([todo(1, 'Resultado')]));
  render(<TodosPanel />);
  await act(async () => {});

  for (const visao of ['Semana', 'Mês', 'Dia']) {
    await buscar('res');
    await screen.findByRole('list', { name: 'Resultados da busca' });
    fireEvent.click(screen.getByRole('button', { name: visao }));
    expect(campo().value).toBe('');
    expect(resultados()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: visao })).toHaveAttribute('aria-pressed', 'true');
  }

  await buscar('res');
  await screen.findByRole('list', { name: 'Resultados da busca' });
  fireEvent.change(campoMes(), { target: { value: '03' } });
  expect(campo().value).toBe('');
  expect(resultados()).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Mês' })).toHaveAttribute('aria-pressed', 'true');
  expect(await screen.findByRole('group', { name: /^Calendário de Março/ })).toBeInTheDocument();
});

it('CA-7: a resposta que chega depois de sair da busca não reabre os resultados', async () => {
  fakeClock();
  const pending = deferred<Response>();
  const { searchCalls } = api(() => pending.promise);
  render(<TodosPanel />);
  await act(async () => {});

  await buscar('lenta');
  await waitFor(() => expect(searchCalls()).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Limpar busca' }));
  pending.resolve(Response.json({ items: [todo(1, 'Tardia')], total: 1 }));
  await act(async () => {});
  advance(50);
  expect(resultados()).not.toBeInTheDocument();
  expect(screen.queryByText('Tardia')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Nova tarefa')).toBeInTheDocument();
});

it.each(['Semana', 'Mês'])('CA-8: clicar num resultado de outro dia (a partir de %s) abre o Dia na data da tarefa, limpa o campo e foca o checkbox', async (visao) => {
  fakeClock();
  const alvo = todo(7, 'Tarefa distante', { plannedDate: '2026-03-10' });
  api(() => ok([alvo]), [alvo]);
  render(<TodosPanel />);
  await act(async () => {});
  fireEvent.click(screen.getByRole('button', { name: visao }));

  await buscar('distante');
  fireEvent.click(await screen.findByRole('button', { name: /^Tarefa distante/ }));
  expect(screen.getByRole('button', { name: 'Dia' })).toHaveAttribute('aria-pressed', 'true');
  expect(campo().value).toBe('');
  expect((screen.getByLabelText('Data planejada') as HTMLInputElement).value).toBe('2026-03-10');
  const caixa = await screen.findByRole('checkbox', { name: 'Tarefa distante' });
  await waitFor(() => expect(caixa).toHaveFocus());
  expect(resultados()).not.toBeInTheDocument();
});
