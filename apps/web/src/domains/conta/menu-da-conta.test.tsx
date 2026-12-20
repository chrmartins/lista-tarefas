import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MenuDaConta } from './menu-da-conta';

const { substituir, recarregar } = vi.hoisted(() => ({ substituir: vi.fn(), recarregar: vi.fn() }));
vi.mock('@/lib/navegar', () => ({ navegar: vi.fn(), substituir, recarregar }));

const conta = { id: 1, nome: 'Ana Souza', email: 'ana@exemplo.com', gratisAte: '2026-12-30T15:00:00.000Z' };
const eu = vi.fn<() => Promise<Response>>();
const sair = vi.fn<() => Promise<Response>>();
const fetchMock = vi.fn((url: string, _init?: RequestInit) => (url === '/api/auth/sair' ? sair() : eu()));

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
const itemSair = () => screen.getByRole('button', { name: 'Sair' });
const clicarSair = () => act(async () => { fireEvent.click(itemSair()); });
const saidas = () => fetchMock.mock.calls.filter(([url]) => url === '/api/auth/sair');

describe('menu da conta', () => {
  it.each([
    ['antes do vencimento', '2026-12-30T14:59:59.000Z', 'Grátis até 30/12'],
    ['no instante do vencimento', '2026-12-30T15:00:00.000Z', 'Grátis até 30/12'],
    ['depois do vencimento', '2026-12-30T15:00:01.000Z', 'Período grátis encerrado em 30/12'],
  ])('CA-8: %s mostra o nome e, no menu, "Sair" e o texto do prazo', async (_quando, agora, texto) => {
    vi.setSystemTime(new Date(agora));
    render(<MenuDaConta />);
    await abrirMenu();
    expect(screen.getByText(texto)).toBeInTheDocument();
    expect(screen.getAllByText(/[Gg]rátis/)).toHaveLength(1);
    expect(itemSair()).toBeEnabled();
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
    expect(itemSair()).toBeDisabled();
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
    expect(itemSair()).toBeEnabled();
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
    expect(itemSair()).toBeEnabled();
    expect(screen.queryByText(/[Gg]rátis/)).not.toBeInTheDocument();
    expect(substituir).not.toHaveBeenCalled();
  });
});
