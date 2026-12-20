import { act, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const substituir = vi.hoisted(() => vi.fn());
vi.mock('@/lib/navegar', () => ({ navegar: vi.fn(), substituir }));
vi.mock('next/navigation', () => ({ usePathname: () => '/kanban/3', useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const fetchMock = vi.fn((_url: string, _init?: RequestInit) => Promise.resolve(Response.json({ message: 'Entre na sua conta' }, { status: 401 })));

beforeEach(() => {
  // A trava de "navega uma vez só" vive no módulo: cada teste abre o app de novo.
  vi.resetModules();
  substituir.mockReset();
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  window.history.pushState(null, '', '/kanban/3?x=1');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function abrir(tela: () => Promise<ReactElement>) {
  const { render } = await import('@/test-utils');
  render(await tela());
  // Respostas, efeitos e novas consultas assentam.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
}

const telas: Array<[string, () => Promise<ReactElement>]> = [
  ['tarefas', async () => { const { TodosPanel } = await import('@/domains/todos'); return <TodosPanel />; }],
  ['mural', async () => { const { default: Pagina } = await import('./mural/page'); return <Pagina />; }],
  ['kanban', async () => { const { KanbanBoard } = await import('@/domains/kanban'); return <KanbanBoard boardId={3} />; }],
  ['conta (menu)', async () => { const { MenuDaConta } = await import('@/domains/conta'); return <MenuDaConta />; }],
];

describe('sessão vencida', () => {
  it.each(telas)('CA-5: um 401 em %s leva a /entrar uma vez, lembrando a página, sem mensagem de erro', async (_nome, tela) => {
    await abrir(tela);
    expect(fetchMock).toHaveBeenCalled();
    expect(substituir).toHaveBeenCalledTimes(1);
    expect(substituir).toHaveBeenCalledWith('/entrar?volta=%2Fkanban%2F3%3Fx%3D1');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('CA-5: com vários pedidos recusados juntos (app inteiro), a tela navega uma vez só', async () => {
    await abrir(async () => {
      const { AppShell } = await import('./app-shell');
      const { KanbanBoard } = await import('@/domains/kanban');
      return <AppShell><KanbanBoard boardId={3} /></AppShell>;
    });
    expect(fetchMock.mock.calls.filter(([url]) => url !== '/api/health').length).toBeGreaterThan(1);
    expect(substituir).toHaveBeenCalledTimes(1);
  });

  it('CA-5: o 401 do login não navega e a resposta chega a quem pediu', async () => {
    const { apiFetch } = await import('@/lib/api-fetch');
    const response = await apiFetch('/api/auth/entrar', { method: 'POST' });
    expect(response.status).toBe(401);
    expect(substituir).not.toHaveBeenCalled();
  });
});
