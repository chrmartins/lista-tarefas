import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Todo } from '@lista-tarefas/contracts';
import { render } from '@/test-utils';
import { localDate } from '@/lib/dates';
import { TodosPanel } from '../todos-panel';

const today = () => localDate();

function todo(id: number, title: string, options: Partial<Todo> = {}): Todo {
  return { id, title, done: false, createdAt: '2026-01-02T12:00:00.000Z', plannedDate: today(), priority: 'media', ...options };
}

type Patch = { id: number; body: Record<string, unknown> };

/** API simulada: PATCH aplica os campos (descrição vazia remove) e `patchResponse` troca a resposta. */
function api(records: Todo[], patchResponse?: (call: Patch) => Promise<Response> | undefined) {
  const patches: Patch[] = [];
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (init?.method === 'PATCH') {
      const id = Number(url.pathname.split('/').at(-1));
      const call = { id, body: JSON.parse(init.body as string) as Record<string, unknown> };
      patches.push(call);
      const custom = patchResponse?.(call);
      if (custom) return custom;
      const task = records.find((item) => item.id === id)!;
      const { description, title, ...rest } = call.body;
      Object.assign(task, rest);
      if (typeof title === 'string') task.title = title.trim();
      if (typeof description === 'string') {
        if (description.trim()) task.description = description.trim();
        else delete task.description;
      }
      return Promise.resolve(Response.json(task));
    }
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    return Promise.resolve(Response.json(from && to ? records.filter((item) => item.plannedDate >= from && item.plannedDate <= to) : records));
  });
  vi.stubGlobal('fetch', fetchMock);
  return patches;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const botao = (titulo: string, sufixo = '') => screen.findByRole('button', { name: `Detalhes de ${titulo}${sufixo}` });
const painel = (titulo: string) => screen.getByRole('region', { name: `Detalhes de ${titulo}` });
const campo = (titulo: string, rotulo: string) => within(painel(titulo)).getByLabelText(rotulo);

async function abrirEdicao(titulo: string, sufixo = '') {
  fireEvent.click(await botao(titulo, sufixo));
  fireEvent.click(within(painel(titulo)).getByRole('button', { name: 'Editar' }));
}

const salvar = (titulo: string) => fireEvent.click(within(painel(titulo)).getByRole('button', { name: 'Salvar' }));

it('CA-1: Editar mostra só a descrição, Salvar e Cancelar, com o foco no campo', async () => {
  api([todo(1, 'Estudar', { description: 'ler o capítulo', priority: 'alta' })]);
  render(<TodosPanel />);
  await abrirEdicao('Estudar', ' (com descrição)');
  expect(campo('Estudar', 'Descrição')).toHaveValue('ler o capítulo');
  expect(campo('Estudar', 'Descrição')).toHaveFocus();
  for (const rotulo of ['Título', 'Data planejada', 'Importância']) expect(within(painel('Estudar')).queryByLabelText(rotulo)).not.toBeInTheDocument();
  expect(within(painel('Estudar')).getByRole('button', { name: 'Salvar' })).toBeEnabled();
  expect(within(painel('Estudar')).getByRole('button', { name: 'Cancelar' })).toBeEnabled();
});

it('CA-2: Salvar envia só a descrição e o nome acessível e o painel mostram o novo valor; descrição vazia remove o sufixo', async () => {
  const patches = api([todo(1, 'Estudar', { description: 'antigo' })]);
  render(<TodosPanel />);
  await abrirEdicao('Estudar', ' (com descrição)');
  fireEvent.change(campo('Estudar', 'Descrição'), { target: { value: '  novo texto\nlinha 2  ' } });
  salvar('Estudar');
  await waitFor(() => expect(painel('Estudar').querySelector('form')).toBeNull());
  expect(patches).toEqual([{ id: 1, body: { description: 'novo texto\nlinha 2' } }]);
  const aberto = painel('Estudar');
  expect(aberto.querySelector('.todo-description')!.textContent).toBe('novo texto\nlinha 2');
  await waitFor(() => expect(aberto).toHaveFocus());

  fireEvent.click(within(aberto).getByRole('button', { name: 'Editar' }));
  fireEvent.change(campo('Estudar', 'Descrição'), { target: { value: '   ' } });
  salvar('Estudar');
  expect(await screen.findByRole('button', { name: 'Detalhes de Estudar' })).toBeInTheDocument();
  expect(patches[1].body).toEqual({ description: '' });
  expect(within(painel('Estudar')).getByText('Sem descrição.')).toBeInTheDocument();
});

it('CA-3: Cancelar e Esc (também na área de texto) voltam à leitura sem PATCH, com o foco no painel', async () => {
  const patches = api([todo(1, 'Estudar', { description: 'original' })]);
  render(<TodosPanel />);
  await abrirEdicao('Estudar', ' (com descrição)');
  fireEvent.change(campo('Estudar', 'Descrição'), { target: { value: 'mudou' } });
  fireEvent.click(within(painel('Estudar')).getByRole('button', { name: 'Cancelar' }));
  expect(within(painel('Estudar')).getByText('original')).toBeInTheDocument();
  expect(painel('Estudar')).toHaveFocus();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

  fireEvent.click(within(painel('Estudar')).getByRole('button', { name: 'Editar' }));
  expect(campo('Estudar', 'Descrição')).toHaveValue('original');
  fireEvent.change(campo('Estudar', 'Descrição'), { target: { value: 'outro' } });
  fireEvent.keyDown(campo('Estudar', 'Descrição'), { key: 'Escape' });
  expect(within(painel('Estudar')).getByText('original')).toBeInTheDocument();
  expect(painel('Estudar')).toHaveFocus();
  expect(patches).toHaveLength(0);
});

it('CA-4: o contador surge a partir de 49.000, mostra o limite em 50.000 e o colado maior é truncado', async () => {
  api([todo(1, 'Estudar')]);
  render(<TodosPanel />);
  await abrirEdicao('Estudar');
  const area = campo('Estudar', 'Descrição') as HTMLTextAreaElement;
  expect(area).toHaveAttribute('maxlength', '50000');
  const contador = area.getAttribute('aria-describedby')!;
  const regiao = () => document.getElementById(contador)!;
  expect(regiao()).toHaveAttribute('aria-live', 'polite');
  fireEvent.change(area, { target: { value: 'a'.repeat(48999) } });
  expect(regiao()).toHaveTextContent('');
  fireEvent.change(area, { target: { value: 'a'.repeat(49000) } });
  expect(regiao()).toHaveTextContent('49.000/50.000');
  fireEvent.change(area, { target: { value: 'a'.repeat(50000) } });
  expect(regiao()).toHaveTextContent('50.000/50.000 (limite atingido)');
  fireEvent.change(area, { target: { value: 'b'.repeat(50500) } });
  expect(area.value).toHaveLength(50000);
});

it('CA-6: falha de rede, 400 com mensagem e 500 mantêm a edição e o texto; Salvar tenta de novo', async () => {
  const falhas: Array<() => Promise<Response>> = [
    () => Promise.reject(new TypeError('rede caiu')),
    () => Promise.resolve(Response.json({ message: 'Descrição inválida' }, { status: 400 })),
    () => Promise.resolve(new Response('erro', { status: 500 })),
  ];
  const esperadas = ['Não foi possível atualizar a tarefa. Tente novamente.', 'Descrição inválida', 'Não foi possível atualizar a tarefa. Tente novamente.'];
  let tentativa = 0;
  api([todo(1, 'Estudar')], () => (tentativa < falhas.length ? falhas[tentativa]() : undefined));
  render(<TodosPanel />);
  await abrirEdicao('Estudar');
  fireEvent.change(campo('Estudar', 'Descrição'), { target: { value: 'meu texto' } });
  for (const mensagem of esperadas) {
    salvar('Estudar');
    expect(await within(painel('Estudar')).findByRole('alert')).toHaveTextContent(mensagem);
    tentativa++;
    expect(within(painel('Estudar')).getByRole('button', { name: 'Salvar' })).toBeEnabled();
    expect(campo('Estudar', 'Descrição')).toHaveValue('meu texto');
    expect(screen.getByRole('checkbox', { name: 'Estudar' })).toBeInTheDocument();
  }
  salvar('Estudar');
  expect(await screen.findByRole('button', { name: 'Detalhes de Estudar (com descrição)' })).toBeInTheDocument();
});

it('CA-7: com o PATCH em andamento, cliques repetidos enviam um só e Salvar e Cancelar ficam desabilitados', async () => {
  let resolver!: (response: Response) => void;
  const patches = api([todo(1, 'Estudar')], () => new Promise<Response>((resolve) => { resolver = resolve; }));
  render(<TodosPanel />);
  await abrirEdicao('Estudar');
  fireEvent.change(campo('Estudar', 'Descrição'), { target: { value: 'outro' } });
  const botaoSalvar = within(painel('Estudar')).getByRole('button', { name: 'Salvar' });
  fireEvent.click(botaoSalvar);
  fireEvent.click(botaoSalvar);
  fireEvent.submit(botaoSalvar.closest('form')!);
  await waitFor(() => expect(botaoSalvar).toBeDisabled());
  expect(within(painel('Estudar')).getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  fireEvent.keyDown(campo('Estudar', 'Descrição'), { key: 'Escape' });
  expect(campo('Estudar', 'Descrição')).toBeInTheDocument();
  expect(patches).toHaveLength(1);
  resolver(Response.json({ ...todo(1, 'Estudar', { description: 'outro' }) }));
  expect(await screen.findByRole('button', { name: 'Detalhes de Estudar (com descrição)' })).toBeInTheDocument();
  expect(patches).toHaveLength(1);
});

it('CA-8: fechar ou abrir outra tarefa com edição suja pergunta antes; sem alteração, não pergunta', async () => {
  const patches = api([todo(1, 'Primeira'), todo(2, 'Segunda')]);
  render(<TodosPanel />);
  // sem alteração: fecha e troca sem perguntar
  await abrirEdicao('Primeira');
  fireEvent.click(await botao('Primeira'));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: /^Detalhes de/ })).not.toBeInTheDocument();

  // fechar com edição suja: Continuar editando mantém tudo
  await abrirEdicao('Primeira');
  fireEvent.change(campo('Primeira', 'Descrição'), { target: { value: 'rascunho' } });
  fireEvent.click(await botao('Primeira'));
  const aviso = await screen.findByRole('alertdialog');
  expect(aviso).toHaveTextContent('Descartar alterações?');
  await waitFor(() => expect(within(aviso).getByRole('button', { name: 'Continuar editando' })).toHaveFocus());
  fireEvent.click(within(aviso).getByRole('button', { name: 'Continuar editando' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(campo('Primeira', 'Descrição')).toHaveValue('rascunho');

  // abrir outra: Descartar abre a pedida sem salvar
  fireEvent.click(await botao('Segunda'));
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Descartar' }));
  expect(painel('Segunda')).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Detalhes de Primeira' })).not.toBeInTheDocument();

  // fechar com edição suja: Descartar fecha
  fireEvent.click(within(painel('Segunda')).getByRole('button', { name: 'Editar' }));
  fireEvent.change(campo('Segunda', 'Descrição'), { target: { value: 'outro rascunho' } });
  fireEvent.click(await botao('Segunda'));
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Descartar' }));
  expect(screen.queryByRole('region', { name: /^Detalhes de/ })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Detalhes de Segunda' })).toHaveFocus();
  expect(patches).toHaveLength(0);
});
