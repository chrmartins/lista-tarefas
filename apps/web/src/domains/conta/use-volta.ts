import { useEffect, useState } from 'react';

/** O `?volta=` do endereço, lido depois de hidratar (as telas de conta são estáticas). */
export function useVolta() {
  const [volta, setVolta] = useState<string | null>(null);
  useEffect(() => setVolta(new URLSearchParams(window.location.search).get('volta')), []);
  return volta;
}
