import { useEffect, useState } from 'react';

export type ApiHealth = 'loading' | 'ok' | 'unavailable';

export const HEALTH_URL = '/api/health';

/** Consulta `GET /api/health` (via rewrite do Next). Nunca lança: falha vira `false`. */
export async function checkApiHealth(signal?: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(HEALTH_URL, { signal, cache: 'no-store' });
    if (!response.ok) return false;
    const body: unknown = await response.json();
    return typeof body === 'object' && body !== null && 'status' in body && body.status === 'ok';
  } catch {
    return false;
  }
}

export function useApiHealth(): ApiHealth {
  const [health, setHealth] = useState<ApiHealth>('loading');

  useEffect(() => {
    const controller = new AbortController();
    void checkApiHealth(controller.signal).then((ok) => {
      if (!controller.signal.aborted) setHealth(ok ? 'ok' : 'unavailable');
    });
    return () => controller.abort();
  }, []);

  return health;
}
