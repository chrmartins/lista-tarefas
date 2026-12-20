import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-fetch';

export type ApiHealth = 'loading' | 'ok' | 'unavailable';

export const HEALTH_URL = '/api/health';

/** Consulta `GET /api/health` (via rewrite do Next). Nunca lança: falha vira `false`. */
export async function checkApiHealth(signal?: AbortSignal): Promise<boolean> {
  try {
    const response = await apiFetch(HEALTH_URL, { signal, cache: 'no-store' });
    if (!response.ok) return false;
    const body: unknown = await response.json();
    return typeof body === 'object' && body !== null && 'status' in body && body.status === 'ok';
  } catch {
    return false;
  }
}

export function useApiHealth(): ApiHealth {
  const query = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => checkApiHealth(signal),
    retry: false,
    networkMode: 'always',
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retryOnMount: false,
  });
  return query.isPending ? 'loading' : query.data ? 'ok' : 'unavailable';
}
