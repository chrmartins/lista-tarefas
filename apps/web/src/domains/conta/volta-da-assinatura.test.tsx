import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { VoltaDaAssinatura } from './volta-da-assinatura';

const conta = {
  id: 1, nome: 'Ana Souza', email: 'ana@exemplo.com', gratisAte: '2026-12-30T15:00:00.000Z',
  situacao: 'gratis', assinaturaAte: null, isento: false,
};
const eu = vi.fn<() => Promise<Response>>();
const fetchMock = vi.fn((_url: string, _init?: RequestInit) => eu());

const semana = (situacao: string) => () => Promise.resolve(Response.json({ ...conta, situacao }));

function abrir(retorno: string) {
  window.history.replaceState(null, '', `/assinatura?retorno=${retorno}`);
  render(<VoltaDaAssinatura />);
}
/** Deixa passar o tempo falso e as respostas já resolvidas. */
const passar = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-19T12:00:00.000Z'));
  eu.mockImplementation(semana('gratis'));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const voltar = () => screen.queryByRole('link', { name: 'Voltar ao app' });

describe('volta da Stripe', () => {
  it('CA-7: sem a situação mudar, mostra "Confirmando pagamento…" e consulta "eu" a cada 2 s', async () => {
    abrir('ok');
    await passar(0);
    expect(screen.getByText('Confirmando pagamento…')).toBeInTheDocument();
    expect(voltar()).not.toBeInTheDocument();
    expect(eu).toHaveBeenCalledTimes(1);
    await passar(2000);
    expect(eu).toHaveBeenCalledTimes(2);
    await passar(4000);
    expect(eu).toHaveBeenCalledTimes(4);
  });

  it.each(['ativa', 'pendente', 'cancelando'])('CA-7: quando vira %s, mostra "Assinatura confirmada." com "Voltar ao app" e para de consultar', async (situacao) => {
    abrir('ok');
    await passar(2000);
    eu.mockImplementation(semana(situacao));
    await passar(2000);
    expect(screen.getByText('Assinatura confirmada.')).toBeInTheDocument();
    expect(voltar()).toHaveAttribute('href', '/tarefas');
    const consultas = eu.mock.calls.length;
    await passar(10_000);
    expect(eu).toHaveBeenCalledTimes(consultas);
  });

  it('CA-8: sem confirmação em 30 s mostra o aviso com "Voltar ao app" e para de consultar', async () => {
    abrir('ok');
    await passar(29_000);
    expect(screen.getByText('Confirmando pagamento…')).toBeInTheDocument();
    await passar(1000);
    expect(screen.getByText('Ainda não recebemos a confirmação. Ela pode levar alguns minutos.')).toBeInTheDocument();
    expect(voltar()).toBeInTheDocument();
    const consultas = eu.mock.calls.length;
    await passar(10_000);
    expect(eu).toHaveBeenCalledTimes(consultas);
  });

  it('CA-8: com "eu" falhando o tempo todo o prazo vence do mesmo jeito, e uma falha no meio não derruba a espera', async () => {
    eu.mockImplementation(() => Promise.resolve(Response.json({}, { status: 500 })));
    abrir('ok');
    await passar(6000);
    expect(screen.getByText('Confirmando pagamento…')).toBeInTheDocument();
    eu.mockImplementation(() => Promise.reject(new TypeError('Failed to fetch')));
    await passar(24_000);
    expect(screen.getByText('Ainda não recebemos a confirmação. Ela pode levar alguns minutos.')).toBeInTheDocument();
    expect(voltar()).toBeInTheDocument();
  });

  it('CA-9: no cancelamento mostra a mensagem e "Voltar ao app", sem erro e sem consultar', async () => {
    abrir('cancelado');
    await passar(10_000);
    expect(screen.getByText('Assinatura não concluída. Nada foi cobrado.')).toBeInTheDocument();
    expect(voltar()).toHaveAttribute('href', '/tarefas');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(eu).not.toHaveBeenCalled();
  });
});
