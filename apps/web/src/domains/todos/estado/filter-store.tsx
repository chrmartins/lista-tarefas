'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { TodoPriority } from '@lista-tarefas/contracts';
import { localDate } from '@/lib/dates';

export const FILTERS = ['Todas', 'Pendentes', 'Concluídas'] as const;
export type TodoFilter = (typeof FILTERS)[number];
export type AgendaView = 'Dia' | 'Semana' | 'Mês';

type FilterState = {
  view: AgendaView;
  today: string;
  date: string;
  setDate: (date: string) => void;
  setView: (view: AgendaView) => void;
  filter: TodoFilter;
  setFilter: (filter: TodoFilter) => void;
  priorityFilter: TodoPriority | 'Todas';
  setPriorityFilter: (filter: TodoPriority | 'Todas') => void;
};
const FilterContext = createContext<StoreApi<FilterState> | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createStore<FilterState>((set) => ({
    view: 'Dia',
    today: '',
    date: '',
    setDate: (date) => set({ date }),
    setView: (view) => set({ view }),
    filter: 'Todas',
    setFilter: (filter) => set({ filter }),
    priorityFilter: 'Todas',
    setPriorityFilter: (priorityFilter) => set({ priorityFilter }),
  })));
  useEffect(() => {
    let previousToday = localDate();
    store.setState({ today: previousToday });
    if (!store.getState().date) store.getState().setDate(previousToday);

    let timer: ReturnType<typeof setTimeout>;
    function checkDate() {
      const currentToday = localDate();
      if (currentToday !== previousToday) {
        const state = store.getState();
        store.setState({
          today: currentToday,
          ...(state.date === previousToday ? { date: currentToday } : {}),
        });
        previousToday = currentToday;
      }

      const now = new Date();
      const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(checkDate, Math.max(1, nextDay.getTime() - now.getTime()));
    }

    const now = new Date();
    const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(checkDate, Math.max(1, nextDay.getTime() - now.getTime()));
    return () => clearTimeout(timer);
  }, [store]);
  return <FilterContext.Provider value={store}>{children}</FilterContext.Provider>;
}

export function useTodoFilter() {
  const store = useContext(FilterContext);
  if (!store) throw new Error('FilterProvider ausente');
  return useStore(store);
}
