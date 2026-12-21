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
/** Os links de topo (Tarefas, Mural, Kanban), sem os projetos. */
const topo = () => within(menu()).getAllByRole('link').filter((link) => !link.getAttribute('href')!.startsWith('/kanban/'));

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
    ['/tarefas', 'Tarefas', ['Kanban', 'Mural']],
    ['/kanban', 'Kanban', ['Tarefas', 'Mural']],
    ['/mural', 'Mural', ['Tarefas', 'Kanban']],
  ])('CA-4: em %s só o link "%s" tem aria-current="page"', async (pathname, atual, outros) => {
    navigation.pathname = pathname;
    render(<AppShell><p>conteúdo</p></AppShell>);
    await screen.findByRole('link', { name: atual });
    expect(menu()).toContainElement(screen.getByRole('link', { name: atual }));
    expect(screen.getByRole('link', { name: atual })).toHaveAttribute('aria-current', 'page');
    for (const outro of outros) expect(screen.getByRole('link', { name: outro })).not.toHaveAttribute('aria-current');
  });

  it('CA-1: o menu lateral tem Tarefas, Mural e Kanban, nessa ordem (Kanban por último, com os projetos embaixo), e Mural leva a /mural', async () => {
    render(<AppShell><p>conteúdo</p></AppShell>);
    await screen.findByRole('link', { name: /Viagem/ });
    expect(topo().map((link) => link.textContent)).toEqual(['Tarefas', 'Mural', 'Kanban']);
    expect(topo()[1]).toHaveAttribute('href', '/mural');
  });

  it('CA-1: três projetos viram três links depois de "Kanban" (o último item), na ordem, com nome e contagem, e "+ Novo projeto" no fim', async () => {
    render(<AppShell><p>conteúdo</p></AppShell>);
    await screen.findByRole('link', { name: /Viagem/ });
    const links = within(menu()).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/tarefas', '/mural', '/kanban', '/kanban/1', '/kanban/2', '/kanban/3']);
    expect(links.slice(3, 6).map((link) => link.textContent)).toEqual(['Fluxo5', 'Reforma da casa0', 'Viagem12']);
    const novo = within(menu()).getByRole('button', { name: '+ Novo projeto' });
    expect(links[5]!.compareDocumentPosition(novo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('CA-2: em /kanban/2 só o projeto 2 e "Kanban" têm aria-current="page"', async () => {
    navigation.pathname = '/kanban/2';
    render(<AppShell><p>conteúdo</p></AppShell>);
    await screen.findByRole('link', { name: /Viagem/ });
    const atuais = within(menu()).getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page');
    expect(atuais.map((link) => link.getAttribute('href'))).toEqual(['/kanban', '/kanban/2']);
  });

  it.each(['/kanban', '/kanban/1'])('CA-3: em %s a lista de projetos aparece embaixo de "Kanban"', async (pathname) => {
    navigation.pathname = pathname;
    render(<AppShell><p>conteúdo</p></AppShell>);
    expect(await screen.findByRole('link', { name: /Reforma da casa/ })).toBeInTheDocument();
  });

  it.each(['/tarefas', '/mural'])('CA-3: em %s a lista de projetos fica escondida até entrar no Kanban', async (pathname) => {
    navigation.pathname = pathname;
    const fetchMock = servidor();
    render(<AppShell><p>conteúdo</p></AppShell>);
    expect(await screen.findByRole('status')).toHaveTextContent('API: ok');
    // escondida de verdade: nem pede a lista (com ela montada, o pedido sai junto com o do status)
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/kanban/boards')).toBe(false);
    expect(topo().map((link) => link.textContent)).toEqual(['Tarefas', 'Mural', 'Kanban']);
    expect(within(menu()).queryByRole('link', { name: /Reforma da casa/ })).not.toBeInTheDocument();
    expect(within(menu()).queryByRole('button', { name: '+ Novo projeto' })).not.toBeInTheDocument();
  });

  it('submenu: em /tarefas a seta "Projetos" (fechada) abre a lista embaixo de "Kanban" e fecha de novo', async () => {
    navigation.pathname = '/tarefas';
    render(<AppShell><p>conteúdo</p></AppShell>);
    const seta = within(menu()).getByRole('button', { name: 'Projetos' });
    expect(seta).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(seta);
    expect(seta).toHaveAttribute('aria-expanded', 'true');
    const projeto = await screen.findByRole('link', { name: /Reforma da casa/ });
    expect(document.getElementById(seta.getAttribute('aria-controls')!)).toContainElement(projeto);
    fireEvent.click(seta);
    expect(seta).toHaveAttribute('aria-expanded', 'false');
    expect(within(menu()).queryByRole('link', { name: /Reforma da casa/ })).not.toBeInTheDocument();
  });

  it('submenu: em /kanban/1 já vem aberto, e a seta fecha a lista sem sair da página', async () => {
    navigation.pathname = '/kanban/1';
    render(<AppShell><p>conteúdo</p></AppShell>);
    await screen.findByRole('link', { name: /Reforma da casa/ });
    const seta = within(menu()).getByRole('button', { name: 'Projetos' });
    expect(seta).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(seta);
    expect(within(menu()).queryByRole('link', { name: /Reforma da casa/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kanban' })).toHaveAttribute('aria-current', 'page');
  });

  it('CA-3: se a lista falha mostra o aviso, o resto do menu segue e "Tentar de novo" traz os projetos', async () => {
    let falhar = true;
    servidor(() => Promise.resolve(falhar ? new Response('{}', { status: 500 }) : Response.json(projetos)));
    render(<AppShell><p>conteúdo</p></AppShell>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar os projetos.');
    expect(topo().map((link) => link.textContent)).toEqual(['Tarefas', 'Mural', 'Kanban']);
    falhar = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('link', { name: /Viagem/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('CA-4: nome de 50 letras tem title e nome acessível com o nome inteiro', async () => {
    const longo = 'Projeto'.padEnd(50, 'x');
    servidor(() => Promise.resolve(Response.json([{ id: 9, name: longo, laneCount: 3, cardCount: 2 }])));
    render(<AppShell><p>conteúdo</p></AppShell>);
    const link = await screen.findByRole('link', { name: new RegExp(longo) });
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
      const botoes = (papel: string) => within(screen.getByRole(papel)).getByRole('button', { name: 'Gerenciar assinatura' });
      expect(botoes('main')).toBeEnabled();
      expect(botoes('navigation')).toBeEnabled();
      fireEvent.click(botoes(clicado));
      await waitFor(() => expect(botoes(outro)).toBeDisabled());
      expect(botoes(clicado)).toBeDisabled();
      fireEvent.click(botoes(outro));
      expect(portal).toHaveBeenCalledTimes(1);
    });
  });
});
