import { fireEvent, screen, within, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { ThemeMenu } from './theme-menu';

const listeners = new Set<() => void>();
let prefersLight = false;

beforeEach(() => {
  prefersLight = false;
  vi.stubGlobal('matchMedia', () => ({
    get matches() { return prefersLight; },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  listeners.clear();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

const abrir = () => {
  fireEvent.click(screen.getByRole('button', { name: /^Tema:/ }));
  return screen.getByRole('group', { name: 'Tema' });
};

it('sem escolha salva o botão diz "Tema: Sistema" e o painel marca Sistema', () => {
  render(<ThemeMenu />);
  const grupo = abrir();
  expect(screen.getByRole('button', { name: 'Tema: Sistema' })).toBeInTheDocument();
  expect(within(grupo).getByRole('menuitemradio', { name: 'Sistema' })).toHaveAttribute('aria-checked', 'true');
  expect(within(grupo).getByRole('menuitemradio', { name: 'Claro' })).toHaveAttribute('aria-checked', 'false');
});

it('escolher Claro aplica na hora, salva, fecha o painel e devolve o foco ao botão', async () => {
  render(<ThemeMenu />);
  fireEvent.click(within(abrir()).getByRole('menuitemradio', { name: 'Claro' }));
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(localStorage.getItem('tema')).toBe('claro');
  expect(screen.queryByRole('group', { name: 'Tema' })).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Tema: Claro' })).toHaveFocus());
});

it('em Sistema, a troca de tema do sistema com a página aberta muda o tema', () => {
  render(<ThemeMenu />);
  fireEvent.click(within(abrir()).getByRole('menuitemradio', { name: 'Sistema' }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  prefersLight = true;
  listeners.forEach((fn) => fn());
  expect(document.documentElement.dataset.theme).toBe('light');
});

it('com Escuro escolhido, a troca do sistema não muda o tema', () => {
  localStorage.setItem('tema', 'escuro');
  render(<ThemeMenu />);
  expect(screen.getByRole('button', { name: 'Tema: Escuro' })).toBeInTheDocument();
  prefersLight = true;
  listeners.forEach((fn) => fn());
  expect(document.documentElement.dataset.theme).not.toBe('light');
});
