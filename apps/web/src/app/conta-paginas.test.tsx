import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { AppShell } from './app-shell';
import CadastroPage from './cadastro/page';
import EntrarPage from './entrar/page';
import EsqueciSenhaPage from './esqueci-senha/page';
import RedefinirSenhaPage from './redefinir-senha/page';

const navigation = vi.hoisted(() => ({ pathname: '/cadastro' }));
vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

/** `vem` antes de `depois` na ordem do HTML, que é a ordem visual. */
const antes = (vem: Element, depois: Element) => Boolean(vem.compareDocumentPosition(depois) & Node.DOCUMENT_POSITION_FOLLOWING);

function semMoldura() {
  expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument();
  expect(screen.queryByRole('banner')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Tema:/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
}

describe('telas de conta', () => {
  it('CA-1: /cadastro mostra a marca, os campos, o botão, o preço e o link, sem cabeçalho nem barra lateral', () => {
    navigation.pathname = '/cadastro';
    const fetchMock = vi.fn(() => Promise.resolve(Response.json([])));
    vi.stubGlobal('fetch', fetchMock);
    render(<AppShell><CadastroPage /></AppShell>);

    expect(screen.getByRole('img', { name: 'Fluxo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Criar conta' })).toBeInTheDocument();
    const campos = [screen.getByLabelText('Nome'), screen.getByLabelText('E-mail'), screen.getByLabelText('Senha')];
    expect(campos[2]).toHaveAttribute('type', 'password');
    const botao = screen.getByRole('button', { name: 'Criar conta' });
    const preco = screen.getByText('Grátis por 30 dias. Depois, R$ 9,90 por mês.');
    const link = screen.getByRole('link', { name: 'Já tenho conta' });
    expect(link).toHaveAttribute('href', '/entrar');
    const ordem = [...campos, botao, preco, link];
    ordem.slice(1).forEach((item, index) => expect(antes(ordem[index]!, item)).toBe(true));
    semMoldura();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('CA-7: /entrar mostra os campos E-mail e Senha, o botão "Entrar" e o link "Criar conta", sem a moldura do app', () => {
    navigation.pathname = '/entrar';
    render(<AppShell><EntrarPage /></AppShell>);

    expect(screen.getByRole('img', { name: 'Fluxo' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
    semMoldura();
  });

  it('CA-2: /esqueci-senha mostra o campo E-mail, o botão "Enviar link" e o link "Voltar para entrar", sem a moldura do app', () => {
    navigation.pathname = '/esqueci-senha';
    render(<AppShell><EsqueciSenhaPage /></AppShell>);

    expect(screen.getByRole('img', { name: 'Fluxo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Esqueci minha senha' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar link' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para entrar' })).toHaveAttribute('href', '/entrar');
    semMoldura();
  });

  it('CA-1: /redefinir-senha mostra as duas senhas e o botão "Salvar nova senha", sem a moldura do app', () => {
    navigation.pathname = '/redefinir-senha';
    window.history.replaceState(null, '', '/redefinir-senha?token=abc');
    render(<AppShell><RedefinirSenhaPage /></AppShell>);

    expect(screen.getByRole('heading', { level: 1, name: 'Redefinir senha' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nova senha')).toHaveAttribute('type', 'password');
    expect(screen.getByLabelText('Repita a nova senha')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeInTheDocument();
    semMoldura();
  });
});
