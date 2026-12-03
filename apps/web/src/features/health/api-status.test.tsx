import { screen } from '@testing-library/react';
import { render } from '../../test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomePage from '../../app/page';
import { ApiStatus } from './api-status';

function mockFetch(impl: () => Promise<Response>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const json = (body: unknown, init?: ResponseInit) => Response.json(body, init);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ApiStatus', () => {
  it('mostra "verificando" enquanto a resposta não chega', () => {
    mockFetch(() => new Promise(() => {}));
    render(<ApiStatus />);
    expect(screen.getByRole('status')).toHaveTextContent('API: verificando…');
  });

  it('mostra "API: ok" quando /api/health responde { status: "ok" }', async () => {
    const fetchMock = mockFetch(() => Promise.resolve(json({ status: 'ok' })));
    render(<ApiStatus />);
    expect(await screen.findByText('API: ok')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/health', expect.objectContaining({ cache: 'no-store' }));
  });

  it('mostra "API: indisponível" quando a resposta não é 2xx (rewrite sem api)', async () => {
    mockFetch(() => Promise.resolve(new Response('', { status: 500 })));
    render(<ApiStatus />);
    expect(await screen.findByText('API: indisponível')).toBeInTheDocument();
  });

  it('mostra "API: indisponível" quando o fetch falha', async () => {
    mockFetch(() => Promise.reject(new TypeError('fetch failed')));
    render(<ApiStatus />);
    expect(await screen.findByText('API: indisponível')).toBeInTheDocument();
  });

  it('mostra "API: indisponível" quando o corpo não é { status: "ok" }', async () => {
    mockFetch(() => Promise.resolve(json({ status: 'down' })));
    render(<ApiStatus />);
    expect(await screen.findByText('API: indisponível')).toBeInTheDocument();
  });
});

describe('HomePage', () => {
  it('mostra o título e o status da api', async () => {
    mockFetch(() => Promise.resolve(json({ status: 'ok' })));
    render(<HomePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Lista de tarefas' })).toBeInTheDocument();
    expect(await screen.findByText('API: ok')).toBeInTheDocument();
  });
});
