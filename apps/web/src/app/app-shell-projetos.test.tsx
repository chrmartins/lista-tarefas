import { fireEvent, screen, waitFor } from '@testing-library/react';
import { render } from '@/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { KanbanInicio } from '@/domains/kanban';
import { AppShell } from './app-shell';

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/kanban', useRouter: () => ({ push: navigation.push, replace: vi.fn() }) }));

/** Um servidor com a lista dada; criar devolve o projeto 100. */
function servidor(lista: unknown[]) {
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    if (url === '/api/kanban/boards') {
      return Promise.resolve(init?.method === 'POST'
        ? Response.json({ id: 100, name: 'Mudança', laneCount: 3, cardCount: 0 }, { status: 201 })
        : Response.json(lista));
    }
    return Promise.resolve(Response.json({ status: 'ok' }));
  }));
}

beforeEach(() => {
  navigation.push.mockReset();
  // celular: a barra é uma gaveta
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const botaoMenu = () => screen.getByRole('button', { name: 'Abrir menu' });

it('CA-3: no celular, criar um projeto fecha a gaveta e o foco não volta ao botão do menu', async () => {
  servidor([{ id: 1, name: 'Reforma', laneCount: 3, cardCount: 0 }]);
  render(<AppShell><p>conteúdo</p></AppShell>);
  fireEvent.click(botaoMenu());
  expect(botaoMenu()).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Kanban' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: '+ Novo projeto' }));
  const campo = screen.getByRole('textbox', { name: 'Nome do projeto' });
  fireEvent.change(campo, { target: { value: 'Mudança' } });
  fireEvent.submit(campo.closest('form')!);
  await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/kanban/100'));
  await waitFor(() => expect(botaoMenu()).toHaveAttribute('aria-expanded', 'false'));
  expect(botaoMenu()).not.toHaveFocus();
});

it('CA-12: no celular, "Novo projeto" do estado vazio abre o diálogo sem abrir a gaveta', async () => {
  servidor([]);
  render(<AppShell><KanbanInicio /></AppShell>);
  fireEvent.click(await screen.findByRole('button', { name: 'Novo projeto' }));
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nome do projeto' })).toHaveFocus());
  expect(screen.getByRole('button', { name: 'Abrir menu', hidden: true })).toHaveAttribute('aria-expanded', 'false');
});
