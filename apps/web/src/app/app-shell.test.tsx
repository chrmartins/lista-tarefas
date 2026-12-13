import { screen } from '@testing-library/react';
import { render } from '@/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './app-shell';

const navigation = vi.hoisted(() => ({ pathname: '/tarefas' }));
vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname }));

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json({ status: 'ok' }))));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AppShell', () => {
  it('CA-3: mostra o título em h1 e o status da API no cabeçalho', async () => {
    render(<AppShell><p>conteúdo</p></AppShell>);
    expect(screen.getByRole('heading', { level: 1, name: 'Lista de tarefas' })).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('API: ok');
    expect(screen.getByText('conteúdo')).toBeInTheDocument();
  });

  it.each([
    ['/tarefas', 'Tarefas', 'Kanban'],
    ['/kanban', 'Kanban', 'Tarefas'],
  ])('CA-4: em %s só o link "%s" tem aria-current="page"', (pathname, atual, outro) => {
    navigation.pathname = pathname;
    render(<AppShell><p>conteúdo</p></AppShell>);
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(nav).toContainElement(screen.getByRole('link', { name: atual }));
    expect(screen.getByRole('link', { name: atual })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: outro })).not.toHaveAttribute('aria-current');
  });
});
