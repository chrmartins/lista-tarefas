import { render as testingRender, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Providers } from './app/providers';

// Cada render recebe caches e filtro novos, como uma aplicação recém-aberta.
export function render(ui: ReactElement, options?: RenderOptions) {
  return testingRender(ui, { wrapper: Providers, ...options });
}
