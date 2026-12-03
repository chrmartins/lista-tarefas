'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';

export const FILTERS = ['Todas', 'Pendentes', 'Concluídas'] as const;
export type TodoFilter = (typeof FILTERS)[number];
type FilterState = { filter: TodoFilter; setFilter: (filter: TodoFilter) => void };
const FilterContext = createContext<StoreApi<FilterState> | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createStore<FilterState>((set) => ({
    filter: 'Todas',
    setFilter: (filter) => set({ filter }),
  })));
  return <FilterContext.Provider value={store}>{children}</FilterContext.Provider>;
}

export function useTodoFilter() {
  const store = useContext(FilterContext);
  if (!store) throw new Error('FilterProvider ausente');
  return useStore(store);
}
