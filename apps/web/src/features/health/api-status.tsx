'use client';

import { useApiHealth, type ApiHealth } from './use-api-health';

const LABELS: Record<ApiHealth, string> = {
  loading: 'API: verificando…',
  ok: 'API: ok',
  unavailable: 'API: indisponível',
};

export function ApiStatus() {
  const health = useApiHealth();
  return (
    <p role="status" data-status={health}>
      {LABELS[health]}
    </p>
  );
}
