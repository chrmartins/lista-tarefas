import type { Todo, TodoPriority } from '@lista-tarefas/contracts';
import { weekdayOf, type TodoFilter } from './filter-store';

export const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export const PRIORITY_LABEL: Record<TodoPriority, string> = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

export const PRIORITY_ORDER: Record<TodoPriority, number> = { alta: 0, media: 1, baixa: 2 };

export function matchesFilter(todo: Todo, filter: TodoFilter, priority: TodoPriority | 'Todas') {
  return (filter === 'Todas' || (filter === 'Concluídas' ? todo.done : !todo.done))
    && (priority === 'Todas' || todo.priority === priority);
}

export function formatPlannedDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR');
}

/** Contagens com separador de milhar (1.284), como o resto da interface em pt-BR. */
export const formatCount = (value: number) => value.toLocaleString('pt-BR');

/** Ordem da lista: mais importante primeiro, e a mais antiga antes entre iguais. */
export const byImportance = (a: Todo, b: Todo) =>
  PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt);

export type MonthCell = { day: string; total: number; done: number; high: boolean };

/** Células do calendário do mês (segunda a domingo): `null` nos dias em branco antes do dia 1. */
export function monthCells(range: { start: string; end: string }, todos: Todo[]): (MonthCell | null)[] {
  const first = weekdayOf(range.start);
  const lead = (first + 6) % 7;
  const total = Number(range.end.slice(8));
  return [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, index) => {
      const day = `${range.start.slice(0, 8)}${String(index + 1).padStart(2, '0')}`;
      const items = todos.filter((todo) => todo.plannedDate === day);
      return {
        day,
        total: items.length,
        done: items.filter((todo) => todo.done).length,
        high: items.some((todo) => todo.priority === 'alta' && !todo.done),
      };
    }),
  ];
}

/** "Dezembro de 2026". */
export function monthTitle(range: { start: string }) {
  return new Date(Number(range.start.slice(0, 4)), Number(range.start.slice(5, 7)) - 1, 1)
    .toLocaleDateString('pt-BR', { month: 'long' }).replace(/^./, (letter) => letter.toUpperCase()) + ` de ${range.start.slice(0, 4)}`;
}

/** Tarefas de um dia da Semana; no dia de hoje da semana atual entram também as atrasadas. */
export function weekTasksOf(day: string, filteredTodos: Todo[], overdueIds: Set<number>, today: string, currentWeek: boolean) {
  const tasks = filteredTodos.filter((todo) => todo.plannedDate === day);
  if (day === today && currentWeek) {
    for (const todo of filteredTodos) {
      if (overdueIds.has(todo.id) && !tasks.some((task) => task.id === todo.id)) tasks.push(todo);
    }
  }
  return tasks.sort(byImportance);
}
