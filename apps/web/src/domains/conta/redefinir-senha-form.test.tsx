import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { EntrarForm } from './entrar-form';
import { RedefinirSenhaForm } from './redefinir-senha-form';

const navegar = vi.hoisted(() => vi.fn());
vi.mock('@/lib/navegar', () => ({ navegar }));

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const resposta = (status: number) => () => Promise.resolve(new Response(status === 204 ? null : '{}', { status }));

beforeEach(() => {
  fetchMock.mockImplementation(resposta(204));
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState(null, '', '/redefinir-senha?token=abc_-123');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  window.history.replaceState(null, '', '/');
});

const nova = () => screen.getByLabelText('Nova senha');
const repita = () => screen.getByLabelText('Repita a nova senha');
const digitar = (senha: string, confirmar = senha) => {
  fireEvent.change(nova(), { target: { value: senha } });
  fireEvent.change(repita(), { target: { value: confirmar } });
};
const salvar = async () => {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeEnabled());
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
  });
};

describe('redefinir senha', () => {
  it('CA-1: senhas iguais e válidas enviam o token e a senha e levam a /entrar com o aviso', async () => {
    render(<RedefinirSenhaForm />);
    digitar('senha-nova-123');
    await salvar();

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/auth/redefinir-senha', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'abc_-123', senha: 'senha-nova-123' }),
    });
    expect(navegar).toHaveBeenCalledExactlyOnceWith('/entrar?senha=redefinida');
  });

  it('CA-1: /entrar com ?senha=redefinida mostra "Senha alterada" e tira o parâmetro do endereço', async () => {
    window.history.replaceState(null, '', '/entrar?senha=redefinida&volta=%2Fmural');
    render(<EntrarForm />);
    expect(await screen.findByRole('status')).toHaveTextContent('Senha alterada. Entre com a nova senha.');
    expect(window.location.search).toBe('?volta=%2Fmural');
  });

  it('CA-1: /entrar sem o parâmetro não mostra o aviso', async () => {
    window.history.replaceState(null, '', '/entrar');
    render(<EntrarForm />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled());
    expect(screen.queryByRole('status')).toBeNull();
  });

  it.each([
    ['curta', 'curta', 'curta', 'Nova senha', 'A senha precisa ter pelo menos 8 caracteres'],
    ['longa demais', 'a'.repeat(129), 'a'.repeat(129), 'Nova senha', 'A senha pode ter no máximo 128 caracteres'],
    ['diferentes', 'senha-nova-123', 'senha-nova-124', 'Repita a nova senha', 'As senhas não conferem'],
  ] as const)('CA-2: senhas %s são recusadas embaixo do campo certo, com foco, sem pedido', async (_caso, senha, confirmar, rotulo, mensagem) => {
    render(<RedefinirSenhaForm />);
    digitar(senha, confirmar);
    await salvar();
    expect(fetchMock).not.toHaveBeenCalled();
    const campo = screen.getByLabelText(rotulo);
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription(mensagem);
    await waitFor(() => expect(campo).toHaveFocus());
  });

  it('CA-3: a recusa 400 mostra "Este link não vale mais" com o link para pedir outro, e mantém o que foi digitado', async () => {
    fetchMock.mockImplementation(resposta(400));
    render(<RedefinirSenhaForm />);
    digitar('senha-nova-123');
    await salvar();
    const alerta = screen.getByRole('alert');
    expect(alerta).toHaveTextContent('Este link não vale mais. Peça um novo.');
    expect(screen.getByRole('link', { name: 'Pedir um novo link' })).toHaveAttribute('href', '/esqueci-senha');
    expect(nova()).toHaveValue('senha-nova-123');
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeEnabled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it.each([
    ['429', resposta(429), 'Muitas tentativas. Tente de novo em alguns minutos.'],
    ['5xx', resposta(503), 'Não foi possível redefinir a senha. Tente novamente.'],
    ['rede', () => Promise.reject(new TypeError('fora do ar')), 'Não foi possível redefinir a senha. Tente novamente.'],
  ] as const)('CA-4: falha %s mostra a mensagem e libera o botão', async (_caso, falha, mensagem) => {
    fetchMock.mockImplementation(falha);
    render(<RedefinirSenhaForm />);
    digitar('senha-nova-123');
    await salvar();
    expect(screen.getByRole('alert')).toHaveTextContent(mensagem);
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeEnabled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('CA-5: sem token a tela mostra o link inválido, sem formulário e sem chamar a API', async () => {
    window.history.replaceState(null, '', '/redefinir-senha');
    render(<RedefinirSenhaForm />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Este link não vale mais. Peça um novo.');
    expect(screen.getByRole('link', { name: 'Pedir um novo link' })).toHaveAttribute('href', '/esqueci-senha');
    expect(screen.queryByLabelText('Nova senha')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('CA-6: o token sai do endereço assim que a tela o lê, e o envio ainda o usa', async () => {
    render(<RedefinirSenhaForm />);
    await waitFor(() => expect(window.location.search).toBe(''));
    expect(window.location.href).not.toContain('abc_-123');
    digitar('senha-nova-123');
    await salvar();
    expect(JSON.parse(fetchMock.mock.calls[0]![1]!.body as string)).toEqual({ token: 'abc_-123', senha: 'senha-nova-123' });
  });
});
