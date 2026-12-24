import type { ReactNode } from 'react';
import type { Todo } from '@lista-tarefas/contracts';
import { weekTasksOf } from '../lib/todo-utils';

/** Grade da semana: uma seção por dia, que também é alvo de soltura no arrasto. */
export function WeekGrid({ days, filteredTodos, overdueIds, today, currentWeek, dropOverDay, isDropTargetDay, renderItem }: {
  days: string[];
  filteredTodos: Todo[];
  overdueIds: Set<number>;
  today: string;
  currentWeek: boolean;
  dropOverDay: string | null;
  isDropTargetDay: (day: string) => boolean;
  renderItem: (todo: Todo, isOverdue: boolean) => ReactNode;
}) {
  return (
    <div className="week-grid" aria-label="Dias da semana">
      {days.map((day) => {
        const tasks = weekTasksOf(day, filteredTodos, overdueIds, today, currentWeek);
        const weekday = new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long' });
        return (
          <section
            key={day}
            className="week-day"
            aria-label={`${weekday}, ${day.split('-').reverse().join('/')}`}
            data-drop-day={day}
            data-today={day === today || undefined}
            data-drop-target={isDropTargetDay(day) || undefined}
            data-drop-over={dropOverDay === day || undefined}
          >
            <h4>
              <span>{weekday.replace('-feira', '')}{day === today ? ' · hoje' : ''}</span>
              <time dateTime={day}>{Number(day.slice(8))}</time>
            </h4>
            {tasks.length > 0 ? (
              <ul className="todo-list week-day-list" aria-label={`Tarefas de ${weekday}`}>
                {tasks.map((todo) => renderItem(todo, day === today && overdueIds.has(todo.id)))}
              </ul>
            ) : <p className="week-day-empty">Sem tarefas</p>}
          </section>
        );
      })}
    </div>
  );
}
