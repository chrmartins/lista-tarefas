import { screen, within } from '@testing-library/react';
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
    ['/tarefas', 'Tarefas', ['Kanban', 'Mural']],
    ['/kanban', 'Kanban', ['Tarefas', 'Mural']],
    ['/mural', 'Mural', ['Tarefas', 'Kanban']],
  ])('CA-4: em %s só o link "%s" tem aria-current="page"', (pathname, atual, outros) => {
    navigation.pathname = pathname;
    render(<AppShell><p>conteúdo</p></AppShell>);
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(nav).toContainElement(screen.getByRole('link', { name: atual }));
    expect(screen.getByRole('link', { name: atual })).toHaveAttribute('aria-current', 'page');
    for (const outro of outros) expect(screen.getByRole('link', { name: outro })).not.toHaveAttribute('aria-current');
  });

  it('CA-1: o menu lateral tem Tarefas, Kanban e Mural, nessa ordem, e Mural leva a /mural', () => {
    navigation.pathname = '/tarefas';
    render(<AppShell><p>conteúdo</p></AppShell>);
    const links = within(screen.getByRole('navigation', { name: 'Principal' })).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Tarefas', 'Kanban', 'Mural']);
    expect(links[2]).toHaveAttribute('href', '/mural');
  });
});
