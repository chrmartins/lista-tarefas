import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { nota, recado, servidorDoMural, type Desvio } from './mural-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

const recusas: Array<[string, () => Promise<Response>, string]> = [
  ['400', () => Promise.resolve(Response.json({ message: 'text é obrigatório e deve ter até 280 caracteres' }, { status: 400 })), 'text é obrigatório e deve ter até 280 caracteres'],
  ['404', () => Promise.resolve(Response.json({ message: 'Recado não encontrado' }, { status: 404 })), 'Recado não encontrado'],
  ['500', () => Promise.resolve(new Response('{}', { status: 500 })), 'Tente novamente.'],
  ['rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Tente novamente.'],
];

const campo = () => screen.findByRole('textbox', { name: 'Texto do recado' });
const recados = () => screen.queryAllByRole('article').map((a) => `${a.getAttribute('data-color')}:${a.querySelector('.note-body')?.textContent}`);

/** Cada ação: o que fazer, o método recusado, o alerta, o mural de antes e o que fica no 404. */
const acoes: Array<[string, () => Promise<void>, string, string, string[], string[]]> = [
  [
    'criar',
    async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Novo recado' }));
      const texto = await campo();
      fireEvent.change(texto, { target: { value: 'Recado novo' } });
      fireEvent.keyDown(texto, { key: 'Escape' });
    },
    'POST', 'Não foi possível criar o recado “Recado novo”.', ['amarelo:Ligar'], ['amarelo:Ligar'],
  ],
  [
    'salvar o texto',
    async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ligar' }));
      const texto = await campo();
      fireEvent.change(texto, { target: { value: 'Ligar já' } });
      fireEvent.keyDown(texto, { key: 'Escape' });
    },
    'PATCH', 'Não foi possível salvar o recado “Ligar”.', ['amarelo:Ligar'], [],
  ],
  [
    'mudar a cor',
    async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ações do recado' }));
      fireEvent.click(within(screen.getByRole('group', { name: 'Mudar cor' })).getByRole('menuitemradio', { name: 'Cor Rosa' }));
    },
    'PATCH', 'Não foi possível mudar a cor do recado “Ligar”.', ['amarelo:Ligar'], [],
  ],
  [
    'excluir',
    async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ações do recado' }));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }));
    },
    'DELETE', 'Não foi possível excluir o recado “Ligar”.', ['amarelo:Ligar'], [],
  ],
];

for (const [nome, fazer, metodo, base, antes, depoisDo404] of acoes) {
  it.each(recusas)(`CA-10: ${nome} recusado por %s volta ao mural de antes e mostra o alerta acima do painel citando o recado`, async (status, recusa, mensagem) => {
    // No 404 o recado já não existe no servidor (outra aba o excluiu).
    const desvio: Desvio = (escrita) => {
      if (escrita.method !== metodo) return undefined;
      if (status === '404' && metodo !== 'POST') api.remover(1);
      // A nova busca fica pendente: o recado sai da tela pela resposta 404, não pela lista nova.
      if (status === '404') api.segurarGets();
      return recusa();
    };
    const api = servidorDoMural([nota(1, 'Ligar')], desvio);
    render(<MuralBoard />);
    await screen.findByRole('article', { name: 'Ligar' });
    await fazer();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(base);
    expect(alerta).toHaveTextContent(mensagem);
    // Acima do painel: o alerta vem antes do mural no HTML.
    expect(alerta.compareDocumentPosition(screen.getByRole('region', { name: 'Mural' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    if (status === '404') {
      await waitFor(() => expect(recados()).toEqual(depoisDo404));
      await waitFor(() => expect(api.gets()).toBe(2));
    } else {
      await waitFor(() => expect(recados()).toEqual(antes));
      expect(api.gets()).toBe(1);
    }
    // Excluir recusado não deixa o aviso com Desfazer na tela.
    if (metodo === 'DELETE') expect(screen.queryByText('Recado excluído.')).not.toBeInTheDocument();
  });
}

it('CA-10: depois do 404 a lista buscada de novo é a do servidor', async () => {
  // O servidor ainda tem o recado (o 404 veio de outra causa): a lista buscada de novo o traz de volta.
  const api = servidorDoMural([nota(1, 'Ligar'), nota(2, 'Outro')], (escrita) => (escrita.method === 'PATCH' ? Promise.resolve(Response.json({ message: 'Recado não encontrado' }, { status: 404 })) : undefined));
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  fireEvent.click(within(recado('Ligar')).getByRole('button', { name: 'Ações do recado' }));
  fireEvent.click(within(screen.getByRole('group', { name: 'Mudar cor' })).getByRole('menuitemradio', { name: 'Cor Céu' }));
  await screen.findByRole('alert');
  await waitFor(() => expect(api.gets()).toBe(2));
  // O servidor falso ainda tem os dois: a tela mostra o que ele devolveu.
  expect(await screen.findByRole('article', { name: 'Ligar' })).toHaveAttribute('data-color', 'amarelo');
  expect(recado('Outro')).toBeInTheDocument();
});
