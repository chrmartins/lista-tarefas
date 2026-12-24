import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { render } from '@/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './app-shell';

const navigation = vi.hoisted(() => ({ pathname: '/tarefas' }));
vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const projetos = [
  { id: 1, name: 'Fluxo', laneCount: 3, cardCount: 5 },
  { id: 2, name: 'Reforma da casa', laneCount: 3, cardCount: 0 },
  { id: 3, name: 'Viagem', laneCount: 3, cardCount: 12 },
];

/** Um servidor de mentira: o status da API e a lista de projetos (que pode falhar). */
function servidor(lista: () => Promise<Response> = () => Promise.resolve(Response.json(projetos))) {
  const fetchMock = vi.fn((url: string) => (url === '/api/kanban/boards' ? lista() : Promise.resolve(Response.json({ status: 'ok' }))));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const menu = () => screen.getByRole('navigation', { name: 'Principal' });
/** Os itens de topo (os links e o menu "Kanban"), na ordem. */
const topo = () => Array.from(menu().querySelectorAll('.app-nav-link')).map((item) => item.textContent);
/** O gatilho do menu; com ele aberto, o resto da página sai da árvore de acessibilidade. */
const kanban = () => screen.getByRole('button', { name: 'Kanban', hidden: true });
const projetosNoMenu = () => screen.getAllByRole('menuitem').filter((item) => item.hasAttribute('href'));

beforeEach(() => {
  // A lista de projetos só aparece dentro do Kanban.
  navigation.pathname = '/kanban';
  servidor();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AppShell', () => {
  it('CA-3: mostra o título em h1 e o status da API no cabeçalho', async () => {
    render(<AppShell><p>conteúdo</p></AppShell>);
    expect(screen.getByRole('heading', { level: 1, name: 'Fluxo' })).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('API: ok');
    expect(screen.getByText('conteúdo')).toBeInTheDocument();
  });

  it.each([
    ['/tarefas', 'Tarefas', ['Mural']],
        ['/mural', 'Mural', ['Tarefas']],
  ])('CA-4: em %s só o link "%s" tem aria-current="page"', async (pathname, atual, outros) => {
    navigation.pathname = pathname;
    render(<AppShell><p>conteúdo</p></AppShell>);
    await screen.findByRole('link', { name: atual });
    expect(menu()).toContainElement(screen.getByRole('link', { name: atual }));
    expect(screen.getByRole('link', { name: atual })).toHaveAttribute('aria-current', 'page');
    for (const outro of outros) expect(screen.getByRole('link', { name: outro })).not.toHaveAttribute('aria-current');
  });

  it('CA-1: o menu lateral tem Tarefas, Mural e o menu Kanban, nessa ordem, e Mural leva a /mural', async () => {
    render(<AppShell><p>conteúdo</p></AppShell>);
    expect(await screen.findByRole('status')).toHaveTextContent('API: ok');
    expect(topo()).toEqual(['Tarefas', 'Mural', 'Kanban']);
    expect(screen.getByRole('link', { name: 'Mural' })).toHaveAttribute('href', '/mural');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('CA-1: o menu "Kanban" lista os três projetos na ordem, com nome e contagem, e "+ Novo projeto" no fim', async () => {
    render(<AppShell><p>conteúdo</p></AppShell>);
    fireEvent.click(kanban());
    await screen.findByRole('menuitem', { name: /Viagem/ });
    expect(projetosNoMenu().map((item) => item.getAttribute('href'))).toEqual(['/kanban/1', '/kanban/2', '/kanban/3']);
    expect(projetosNoMenu().map((item) => item.textContent)).toEqual(['Fluxo5', 'Reforma da casa0', 'Viagem12']);
    expect(screen.getAllByRole('menuitem').at(-1)).toHaveTextContent('+ Novo projeto');
  });

  it('CA-2: em /kanban/2 o "Kanban" e o projeto 2 têm aria-current="page"', async () => {
    navigation.pathname = '/kanban/2';
    render(<AppShell><p>conteúdo</p></AppShell>);
    expect(kanban()).toHaveAttribute('aria-current', 'page');
    fireEvent.click(kanban());
    await screen.findByRole('menuitem', { name: /Viagem/ });
    const atuais = projetosNoMenu().filter((item) => item.getAttribute('aria-current') === 'page');
    expect(atuais.map((item) => item.getAttribute('href'))).toEqual(['/kanban/2']);
  });

  it.each(['/tarefas', '/mural'])('CA-3: em %s o "Kanban" não está marcado e o menu abre com os projetos', async (pathname) => {
    navigation.pathname = pathname;
    render(<AppShell><p>conteúdo</p></AppShell>);
    expect(kanban()).not.toHaveAttribute('aria-current');
    expect(kanban()).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(kanban());
    expect(kanban()).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByRole('menuitem', { name: /Reforma da casa/ })).toBeInTheDocument();
  });

  it('CA-3: se a lista falha o menu mostra o aviso e "Tentar de novo" traz os projetos', async () => {
    let falhar = true;
    servidor(() => Promise.resolve(falhar ? new Response('{}', { status: 500 }) : Response.json(projetos)));
    render(<AppShell><p>conteúdo</p></AppShell>);
    fireEvent.click(kanban());
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar os projetos.');
    falhar = false;
    fireEvent.click(screen.getByRole('menuitem', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('menuitem', { name: /Viagem/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('CA-4: nome de 50 letras tem title e nome acessível com o nome inteiro', async () => {
    const longo = 'Projeto'.padEnd(50, 'x');
    servidor(() => Promise.resolve(Response.json([{ id: 9, name: longo, laneCount: 3, cardCount: 2 }])));
    render(<AppShell><p>conteúdo</p></AppShell>);
    fireEvent.click(kanban());
    const link = await screen.findByRole('menuitem', { name: new RegExp(longo) });
    expect(link).toHaveAttribute('title', longo);
    expect(link).toHaveAccessibleName(`${longo}2`);
  });

  describe('pagamento pendente', () => {
    const conta = {
      id: 1, nome: 'Ana Souza', email: 'ana@exemplo.com', gratisAte: '2026-12-30T15:00:00.000Z',
      situacao: 'gratis', assinaturaAte: '2027-01-15T15:00:00.000Z', isento: false,
    };
    const comSituacao = (situacao: string) => vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(
      url === '/api/auth/eu' ? Response.json({ ...conta, situacao }) : Response.json({ status: 'ok' }),
    )));

    it('CA-6: em `pendente` o topo do conteúdo avisa e oferece "Gerenciar assinatura", antes do conteúdo', async () => {
      navigation.pathname = '/tarefas';
      comSituacao('pendente');
      render(<AppShell><p>conteúdo</p></AppShell>);
      const aviso = await screen.findByText('Pagamento pendente: atualize o cartão');
      const botao = screen.getByRole('button', { name: 'Gerenciar assinatura' });
      expect(aviso.closest('main')).toContainElement(botao);
      expect(aviso.compareDocumentPosition(screen.getByText('conteúdo')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it.each(['gratis', 'ativa', 'cancelando', 'leitura'])('CA-6: em `%s` não há aviso', async (situacao) => {
      navigation.pathname = '/tarefas';
      comSituacao(situacao);
      render(<AppShell><p>conteúdo</p></AppShell>);
      await screen.findByRole('button', { name: 'Ana Souza' });
      expect(screen.queryByText('Pagamento pendente: atualize o cartão')).not.toBeInTheDocument();
    });

    it('a troca de página lê a situação de novo (o webhook muda a conta por fora)', async () => {
      navigation.pathname = '/tarefas';
      comSituacao('gratis');
      const { rerender } = render(<AppShell><p>conteúdo</p></AppShell>);
      await screen.findByRole('button', { name: 'Ana Souza' });
      expect(screen.queryByText('Pagamento pendente: atualize o cartão')).not.toBeInTheDocument();
      comSituacao('pendente');
      navigation.pathname = '/mural';
      rerender(<AppShell><p>conteúdo</p></AppShell>);
      expect(await screen.findByText('Pagamento pendente: atualize o cartão')).toBeInTheDocument();
    });

    it.each([
      ['o aviso', 'main', 'navigation'],
      ['o menu', 'navigation', 'main'],
    ])('CA-5: clicar em "Gerenciar assinatura" em %s desabilita o outro e sai um pedido só', async (_onde, clicado, outro) => {
      navigation.pathname = '/tarefas';
      const portal = vi.fn(() => new Promise<Response>(() => {}));
      vi.stubGlobal('fetch', vi.fn((url: string) => {
        if (url === '/api/assinatura/portal') return portal();
        return Promise.resolve(url === '/api/auth/eu' ? Response.json({ ...conta, situacao: 'pendente' }) : Response.json({ status: 'ok' }));
      }));
      render(<AppShell><p>conteúdo</p></AppShell>);
      await screen.findByText('Pagamento pendente: atualize o cartão');
      fireEvent.click(screen.getByRole('button', { name: 'Ana Souza' }));
      // O do menu é um item do `DropdownMenu`, que fica fora da barra (portal).
      const botoes = (papel: string) => (papel === 'main'
        ? within(screen.getByRole('main')).getByRole('button', { name: 'Gerenciar assinatura' })
        : screen.getByRole('menuitem', { name: 'Gerenciar assinatura' }));
      const desabilitado = (papel: string) => botoes(papel).matches(':disabled, [aria-disabled="true"]');
      expect(desabilitado('main')).toBe(false);
      expect(desabilitado('navigation')).toBe(false);
      fireEvent.click(botoes(clicado));
      await waitFor(() => expect(desabilitado(outro)).toBe(true));
      expect(desabilitado(clicado)).toBe(true);
      fireEvent.click(botoes(outro));
      expect(portal).toHaveBeenCalledTimes(1);
    });
  });
});
