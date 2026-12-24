import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MenuDaConta } from './menu-da-conta';

const { substituir, recarregar, navegar } = vi.hoisted(() => ({ substituir: vi.fn(), recarregar: vi.fn(), navegar: vi.fn() }));
vi.mock('@/lib/navegar', () => ({ navegar, substituir, recarregar }));

const conta = {
  id: 1, nome: 'Ana Souza', email: 'ana@exemplo.com', gratisAte: '2026-12-30T15:00:00.000Z',
  situacao: 'gratis', assinaturaAte: null, isento: false,
};
const eu = vi.fn<() => Promise<Response>>();
const sair = vi.fn<() => Promise<Response>>();
const pedido = vi.fn<(url: string) => Promise<Response>>();
const fetchMock = vi.fn((url: string, _init?: RequestInit) => {
  if (url === '/api/auth/sair') return sair();
  if (url.startsWith('/api/assinatura/')) return pedido(url);
  return eu();
});
const comConta = (parcial: object) => eu.mockImplementation(() => Promise.resolve(Response.json({ ...conta, ...parcial })));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-19T12:00:00.000Z'));
  eu.mockImplementation(() => Promise.resolve(Response.json(conta)));
  sair.mockImplementation(() => Promise.resolve(new Response(null, { status: 204 })));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const abrirMenu = async (nome = 'Ana Souza') => fireEvent.click(await screen.findByRole('button', { name: nome }));
const itemSair = () => screen.getByRole('menuitem', { name: 'Sair' });
const clicarSair = () => act(async () => { fireEvent.click(itemSair()); });
const saidas = () => fetchMock.mock.calls.filter(([url]) => url === '/api/auth/sair');

describe('menu da conta', () => {
  it.each([
    ['antes do vencimento', '2026-12-30T14:59:59.000Z', 'gratis', 'Grátis até 30/12'],
    ['no instante do vencimento', '2026-12-30T15:00:00.000Z', 'gratis', 'Grátis até 30/12'],
    ['depois do vencimento', '2026-12-30T15:00:01.000Z', 'leitura', 'Período grátis encerrado'],
  ])('CA-8: %s mostra o nome e, no menu, "Sair" e o texto do prazo', async (_quando, agora, situacao, texto) => {
    vi.setSystemTime(new Date(agora));
    comConta({ situacao });
    render(<MenuDaConta />);
    await abrirMenu();
    expect(screen.getByText(texto, { exact: true })).toBeInTheDocument();
    expect(screen.getAllByText(/[Gg]rátis/)).toHaveLength(1);
    expect(itemSair()).not.toHaveAttribute('aria-disabled');
  });

  it('CA-9: "Sair" encerra a sessão no servidor e troca a página por /entrar', async () => {
    render(<MenuDaConta />);
    await abrirMenu();
    await clicarSair();
    expect(saidas()).toEqual([['/api/auth/sair', { method: 'POST' }]]);
    expect(substituir).toHaveBeenCalledWith('/entrar');
  });

  it('CA-9: a página trazida de volta pelo cache do navegador carrega de novo', () => {
    render(<MenuDaConta />);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }));
    expect(recarregar).not.toHaveBeenCalled();
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    expect(recarregar).toHaveBeenCalledTimes(1);
  });

  it('CA-10: enquanto envia, "Sair" fica desabilitado e não repete o pedido', async () => {
    sair.mockImplementation(() => new Promise(() => {}));
    render(<MenuDaConta />);
    await abrirMenu();
    await clicarSair();
    expect(itemSair()).toHaveAttribute('aria-disabled', 'true');
    await clicarSair();
    expect(saidas()).toHaveLength(1);
    expect(substituir).not.toHaveBeenCalled();
  });

  it.each([
    ['rede', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['5xx', () => Promise.resolve(Response.json({}, { status: 500 }))],
  ])('CA-10: na falha de %s a pessoa continua no app, com a mensagem, e pode tentar de novo', async (_tipo, resposta) => {
    sair.mockImplementation(resposta);
    render(<MenuDaConta />);
    await abrirMenu();
    await clicarSair();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível sair. Tente novamente.');
    expect(itemSair()).not.toHaveAttribute('aria-disabled');
    expect(substituir).not.toHaveBeenCalled();
  });

  it.each([
    ['ainda não respondeu', () => new Promise<Response>(() => {})],
    ['falhou com 500', () => Promise.resolve(Response.json({}, { status: 500 }))],
  ])('CA-11: quando "eu" %s, o rodapé mostra "Conta" com "Sair", sem data', async (_caso, resposta) => {
    eu.mockImplementation(resposta);
    render(<MenuDaConta />);
    await act(async () => {});
    await abrirMenu('Conta');
    expect(itemSair()).not.toHaveAttribute('aria-disabled');
    expect(screen.queryByText(/[Gg]rátis/)).not.toBeInTheDocument();
    expect(substituir).not.toHaveBeenCalled();
  });

  it.each([
    ['gratis', null, 'Grátis até 30/12'],
    ['ativa', '2027-01-15T15:00:00.000Z', 'Assinatura ativa · renova em 15/01'],
    ['pendente', '2027-01-15T15:00:00.000Z', 'Pagamento pendente: atualize o cartão'],
    ['cancelando', '2027-01-15T15:00:00.000Z', 'Assinatura cancelada · acesso até 15/01'],
    ['leitura', null, 'Período grátis encerrado'],
    ['leitura', '2027-01-15T15:00:00.000Z', 'Assinatura encerrada'],
  ])('CA-1: situação %s (assinaturaAte %s) mostra "%s"', async (situacao, assinaturaAte, texto) => {
    comConta({ situacao, assinaturaAte });
    render(<MenuDaConta />);
    await abrirMenu();
    expect(screen.getByText(texto, { exact: true })).toBeInTheDocument();
  });

  it('CA-2: conta isenta não vê texto de cobrança nem botões de assinatura', async () => {
    comConta({ isento: true, situacao: 'gratis' });
    render(<MenuDaConta />);
    await abrirMenu();
    expect(itemSair()).not.toHaveAttribute('aria-disabled');
    expect(screen.queryByText(/[Gg]rátis|Assinatura|Pagamento/)).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Assinar|Gerenciar/ })).not.toBeInTheDocument();
  });

  it.each([
    ['gratis', true], ['leitura', true], ['ativa', false], ['pendente', false], ['cancelando', false],
  ])('CA-3: em %s o botão "Assinar por R$ 9,90/mês" aparece: %s', async (situacao, aparece) => {
    comConta({ situacao, assinaturaAte: situacao === 'gratis' ? null : '2027-01-15T15:00:00.000Z' });
    render(<MenuDaConta />);
    await abrirMenu();
    expect(screen.queryByRole('menuitem', { name: 'Assinar por R$ 9,90/mês' }) !== null).toBe(aparece);
    // E o contrário: quem já tem assinatura gerencia, quem não tem não vê "Gerenciar".
    expect(screen.queryByRole('menuitem', { name: 'Gerenciar assinatura' }) !== null).toBe(!aparece);
  });

  it('CA-3: "Assinar" pede o checkout e leva a página à URL recebida', async () => {
    pedido.mockImplementation(() => Promise.resolve(Response.json({ url: 'https://checkout.stripe.test/c?x=1' })));
    render(<MenuDaConta />);
    await abrirMenu();
    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Assinar por R$ 9,90/mês' })); });
    expect(pedido).toHaveBeenCalledWith('/api/assinatura/checkout');
    expect(navegar).toHaveBeenCalledWith('https://checkout.stripe.test/c?x=1');
  });

  it.each(['ativa', 'pendente', 'cancelando'])('CA-4: em %s "Gerenciar assinatura" pede o portal e leva a página à URL recebida', async (situacao) => {
    comConta({ situacao, assinaturaAte: '2027-01-15T15:00:00.000Z' });
    pedido.mockImplementation(() => Promise.resolve(Response.json({ url: 'https://portal.stripe.test/p?x=1' })));
    render(<MenuDaConta />);
    await abrirMenu();
    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Gerenciar assinatura' })); });
    expect(pedido).toHaveBeenCalledWith('/api/assinatura/portal');
    expect(navegar).toHaveBeenCalledWith('https://portal.stripe.test/p?x=1');
  });

  it('CA-5: com o pedido em andamento, o segundo clique não envia outro e o botão fica desabilitado', async () => {
    pedido.mockImplementation(() => new Promise(() => {}));
    render(<MenuDaConta />);
    await abrirMenu();
    const botao = screen.getByRole('menuitem', { name: 'Assinar por R$ 9,90/mês' });
    await act(async () => { fireEvent.click(botao); });
    await act(async () => { fireEvent.click(botao); });
    expect(pedido).toHaveBeenCalledTimes(1);
    expect(botao).toHaveAttribute('aria-disabled', 'true');
  });

  it.each([
    ['503', () => Promise.resolve(Response.json({}, { status: 503 })), 'Assinatura indisponível no momento'],
    ['rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Não foi possível abrir a página de assinatura. Tente novamente.'],
  ])('CA-5: na falha de %s a mensagem aparece junto do botão, que volta a funcionar', async (_tipo, resposta, mensagem) => {
    pedido.mockImplementation(resposta);
    render(<MenuDaConta />);
    await abrirMenu();
    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Assinar por R$ 9,90/mês' })); });
    expect(screen.getByRole('alert')).toHaveTextContent(mensagem);
    expect(screen.getByRole('menuitem', { name: 'Assinar por R$ 9,90/mês' })).not.toHaveAttribute('aria-disabled');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('CA-5: no 409 a situação é lida de novo e o menu passa a mostrar "Assinatura ativa"', async () => {
    pedido.mockImplementation(() => Promise.resolve(Response.json({}, { status: 409 })));
    render(<MenuDaConta />);
    await abrirMenu();
    expect(eu).toHaveBeenCalledTimes(1);
    comConta({ situacao: 'ativa', assinaturaAte: '2027-01-15T15:00:00.000Z' });
    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Assinar por R$ 9,90/mês' })); });
    expect(eu).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('Assinatura ativa · renova em 15/01')).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Assinar por R$ 9,90/mês' })).not.toBeInTheDocument();
  });
});
