import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useModoLeitura } from '@/domains/conta';
import { apiFetch } from '@/lib/api-fetch';
import { render } from '@/test-utils';
import { AppShell } from './app-shell';

const navigation = vi.hoisted(() => ({ pathname: '/tarefas' }));
vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
const { navegar } = vi.hoisted(() => ({ navegar: vi.fn() }));
vi.mock('@/lib/navegar', () => ({ navegar, substituir: vi.fn(), recarregar: vi.fn() }));

const SEM_ASSINATURA = 'Seu período grátis acabou. Seus dados estão aqui: assine para voltar a editar.';
const ENCERRADA = 'Sua assinatura acabou. Seus dados estão aqui: assine para voltar a editar.';

const base = {
  id: 1, nome: 'Ana Souza', email: 'ana@exemplo.com', gratisAte: '2026-12-01T15:00:00.000Z',
  situacao: 'leitura', assinaturaAte: null, isento: false,
};

let eu: object;
const checkout = vi.fn(() => Promise.resolve(Response.json({ url: 'https://checkout.exemplo.com/sessao' })));

beforeEach(() => {
  navigation.pathname = '/tarefas';
  eu = base;
  vi.stubGlobal('fetch', vi.fn((url: string) => {
    if (url === '/api/auth/eu') return Promise.resolve(Response.json(eu));
    if (url === '/api/assinatura/checkout') return checkout();
    if (url === '/api/escrever') return Promise.resolve(Response.json({ message: 'Assine para voltar a editar' }, { status: 402 }));
    return Promise.resolve(Response.json({ status: 'ok' }));
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

/** Um controle de escrita qualquer: trava em modo leitura, como os das telas. */
function Sonda() {
  const leitura = useModoLeitura();
  return <button disabled={leitura} onClick={() => void apiFetch('/api/escrever', { method: 'POST' })}>Escrever</button>;
}

const principal = () => within(screen.getByRole('main'));
const montar = () => render(<AppShell><Sonda /></AppShell>);

describe('modo leitura no AppShell', () => {
  it('CA-1: em leitura sem assinatura o topo do conteúdo avisa o fim do período grátis, antes do conteúdo', async () => {
    montar();
    const aviso = await principal().findByText(SEM_ASSINATURA);
    expect(aviso.compareDocumentPosition(screen.getByRole('button', { name: 'Escrever' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(aviso.closest('main')?.firstElementChild).toBe(aviso.parentElement);
  });

  it('CA-1: em leitura com assinatura encerrada o aviso diz "Sua assinatura acabou."', async () => {
    eu = { ...base, assinaturaAte: '2026-12-10T15:00:00.000Z' };
    montar();
    expect(await principal().findByText(ENCERRADA)).toBeInTheDocument();
    expect(principal().queryByText(SEM_ASSINATURA)).not.toBeInTheDocument();
  });

  it('CA-1: "Assinar por R$ 9,90/mês" do aviso leva ao checkout', async () => {
    montar();
    await principal().findByText(SEM_ASSINATURA);
    fireEvent.click(principal().getByRole('button', { name: 'Assinar por R$ 9,90/mês' }));
    await waitFor(() => expect(navegar).toHaveBeenCalledWith('https://checkout.exemplo.com/sessao'));
    expect(checkout).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['gratis', {}],
    ['ativa', {}],
    ['pendente', {}],
    ['cancelando', {}],
    ['leitura', { isento: true }],
  ])('CA-1: em `%s` (%o) o aviso do modo leitura não aparece', async (situacao, extra) => {
    eu = { ...base, situacao, ...extra };
    montar();
    await screen.findByRole('button', { name: 'Ana Souza' });
    expect(principal().queryByText(SEM_ASSINATURA)).not.toBeInTheDocument();
    expect(principal().queryByText(ENCERRADA)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Escrever' })).toBeEnabled();
  });

  it('CA-5: o 402 de uma escrita com a tela ainda editável lê a conta de novo e mostra o aviso e as travas sem recarregar', async () => {
    eu = { ...base, situacao: 'gratis' };
    montar();
    await screen.findByRole('button', { name: 'Ana Souza' });
    expect(screen.getByRole('button', { name: 'Escrever' })).toBeEnabled();

    eu = base;
    fireEvent.click(screen.getByRole('button', { name: 'Escrever' }));
    expect(await principal().findByText(SEM_ASSINATURA)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Escrever' })).toBeDisabled();
  });

  it('CA-6: a conta que voltou a ter acesso perde o aviso e as travas ao trocar de página, sem sair e entrar', async () => {
    const { rerender } = montar();
    await principal().findByText(SEM_ASSINATURA);
    expect(screen.getByRole('button', { name: 'Escrever' })).toBeDisabled();

    eu = { ...base, situacao: 'ativa', assinaturaAte: '2027-01-15T15:00:00.000Z' };
    navigation.pathname = '/mural';
    rerender(<AppShell><Sonda /></AppShell>);
    await waitFor(() => expect(principal().queryByText(SEM_ASSINATURA)).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Escrever' })).toBeEnabled();
  });
});
