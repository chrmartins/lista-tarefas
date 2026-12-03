'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { TodoPriority } from '@lista-tarefas/contracts';

export const FILTERS = ['Todas', 'Pendentes', 'Concluídas'] as const;
export type TodoFilter = (typeof FILTERS)[number];
export function localDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDate(date: string, offset: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return localDate(new Date(year, month - 1, day + offset));
}

export function weekRange(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const selected = new Date(year, month - 1, day);
  const mondayOffset = (selected.getDay() + 6) % 7;
  const start = localDate(new Date(year, month - 1, day - mondayOffset));
  return { start, end: shiftDate(start, 6) };
}

export type AgendaView = 'Dia' | 'Semana' | 'Mês';

const pad = (value: number, size = 2) => String(value).padStart(size, '0');

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** Primeiro e último dia do mês de `date`, por aritmética de texto (vale para qualquer ano de quatro dígitos). */
export function monthRange(date: string) {
  const [year, month] = date.split('-').map(Number);
  return { start: `${pad(year, 4)}-${pad(month)}-01`, end: `${pad(year, 4)}-${pad(month)}-${pad(daysInMonth(year, month))}` };
}

/** Primeiro dia do mês deslocado em `offset` meses. */
export function shiftMonth(date: string, offset: number): string {
  const [year, month] = date.split('-').map(Number);
  const index = year * 12 + (month - 1) + offset;
  return `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1)}-01`;
}

/** Dia da semana (0 = domingo) de uma data ISO, inclusive anos anteriores a 100. */
export function weekdayOf(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(2000, 0, 1);
  value.setFullYear(year, month - 1, day);
  return value.getDay();
}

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
