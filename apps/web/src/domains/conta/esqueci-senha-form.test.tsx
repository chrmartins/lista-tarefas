import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { EntrarForm } from './entrar-form';
import { EsqueciSenhaForm, CONFIRMACAO_DO_LINK } from './esqueci-senha-form';

const navegar = vi.hoisted(() => vi.fn());
vi.mock('@/lib/navegar', () => ({ navegar }));

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const resposta = (status: number) => () => Promise.resolve(new Response(status === 204 ? null : '{}', { status }));

beforeEach(() => {
  fetchMock.mockImplementation(resposta(204));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const campo = () => screen.getByLabelText('E-mail');
const digitar = (value: string) => fireEvent.change(campo(), { target: { value } });
const enviar = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link' }));
  });
};

describe('esqueci minha senha', () => {
  it('CA-1: /entrar tem o link "Esqueci minha senha" para /esqueci-senha', () => {
    render(<EntrarForm />);
    expect(screen.getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute('href', '/esqueci-senha');
  });

  it('CA-2: um e-mail válido envia o JSON normalizado e troca o formulário pela confirmação', async () => {
    render(<EsqueciSenhaForm />);
    digitar('  Ana@Exemplo.com ');
    await enviar();

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/auth/esqueci-senha', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ana@exemplo.com' }),
    });
    expect(screen.getByRole('status')).toHaveTextContent(CONFIRMACAO_DO_LINK);
    expect(screen.queryByLabelText('E-mail')).toBeNull();
    expect(screen.getByRole('link', { name: 'Voltar para entrar' })).toHaveAttribute('href', '/entrar');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('CA-2: o botão fica desabilitado durante o pedido e um segundo clique não envia de novo', async () => {
    let concluir!: () => void;
    fetchMock.mockImplementation(() => new Promise((resolver) => { concluir = () => resolver(new Response(null, { status: 204 })); }));
    render(<EsqueciSenhaForm />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar link' })).toBeEnabled());
    digitar('ana@exemplo.com');
    await enviar();
    expect(screen.getByRole('button', { name: 'Enviar link' })).toBeDisabled();
    await enviar();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => { concluir(); });
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it.each(['', 'sem-arroba'])('CA-3: o e-mail %j é recusado embaixo do campo, com foco, sem pedido', async (valor) => {
    render(<EsqueciSenhaForm />);
    digitar(valor);
    await enviar();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(campo()).toHaveAttribute('aria-invalid', 'true');
    expect(campo()).toHaveAccessibleDescription('E-mail inválido');
    await waitFor(() => expect(campo()).toHaveFocus());
  });

  it('CA-4: o limite (429) mostra a mensagem no formulário, mantém o e-mail e libera o botão', async () => {
    fetchMock.mockImplementation(resposta(429));
    render(<EsqueciSenhaForm />);
    digitar('ana@exemplo.com');
    await enviar();
    expect(screen.getByRole('alert')).toHaveTextContent('Muitas tentativas. Tente de novo em alguns minutos.');
    expect(campo()).toHaveValue('ana@exemplo.com');
    expect(screen.getByRole('button', { name: 'Enviar link' })).toBeEnabled();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it.each([['5xx', resposta(503)], ['rede', () => Promise.reject(new TypeError('fora do ar'))]] as const)(
    'CA-5: falha de %s mostra "Não foi possível enviar o link" e libera o botão', async (_quando, falha) => {
      fetchMock.mockImplementation(falha);
      render(<EsqueciSenhaForm />);
      digitar('ana@exemplo.com');
      await enviar();
      expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível enviar o link. Tente novamente.');
      expect(screen.getByRole('button', { name: 'Enviar link' })).toBeEnabled();
      expect(campo()).toHaveValue('ana@exemplo.com');
    });
});
