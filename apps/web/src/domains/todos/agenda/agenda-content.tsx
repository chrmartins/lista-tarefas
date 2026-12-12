import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import type { Todo, TodoPriority } from '@lista-tarefas/contracts';
import { MonthCalendar } from './month-calendar';
import { EmptyIllustration, LoadingSkeleton } from '../tarefa/todo-art';
import { matchesFilter } from '../lib/todo-utils';
import { WeekGrid } from './week-grid';
import { LOAD_ERROR, type TodosStatus } from '../dados/use-todos';
import type { AgendaView, TodoFilter } from '../estado/filter-store';

/** Corpo da agenda sob o formulário: carregando, erro, vazio, lista do Dia, calendário do Mês ou grade da Semana. */
export function AgendaContent({
  view, status, todos, filteredTodos, displayedTodos, overdueIds, exitingIds, today, date, range, monthLabel,
  blockPartialList, filter, priorityFilter, weekDays, currentWeek, dropOverDay, isDropTargetDay, updateError, renderItem, onOpenDay,
}: {
  view: AgendaView;
  status: TodosStatus;
  todos: Todo[];
  filteredTodos: Todo[];
  displayedTodos: Todo[];
  overdueIds: Set<number>;
  exitingIds: Set<number>;
  today: string;
  date: string;
  range: { start: string; end: string } | undefined;
  monthLabel: string;
  blockPartialList: boolean;
  filter: TodoFilter;
  priorityFilter: TodoPriority | 'Todas';
  weekDays: string[];
  currentWeek: boolean;
  dropOverDay: string | null;
  isDropTargetDay: (day: string) => boolean;
  updateError: string | null;
  renderItem: (todo: Todo, isOverdue: boolean, exiting?: boolean) => ReactNode;
  onOpenDay: (day: string) => void;
}) {
  const isMonth = view === 'Mês';
  return (
    <>
      {status === 'loading' && (
        <div className="loading-area">
          <p role="status" aria-label="Carregando tarefas" className="loading-label">Carregando tarefas…</p>
          <LoadingSkeleton />
        </div>
      )}
      {status === 'error' && <Alert as="p" role="alert" className="todo-error load-error">{LOAD_ERROR}</Alert>}
      {view === 'Dia' && status === 'ready' && todos.length === 0 && (
        <div className="empty-state">
          <EmptyIllustration />
          <p>Nenhuma tarefa ainda</p>
          <span>Adicione uma tarefa para começar.</span>
        </div>
      )}

      {!blockPartialList && !isMonth && todos.length > 0 && (
        <>
          {filteredTodos.length === 0 && (
            <div className="empty-state filtered-empty">
              <EmptyIllustration filtered />
              <p>Nenhuma tarefa corresponde ao filtro</p>
              <span>Experimente outra opção acima.</span>
            </div>
          )}
          {view === 'Dia' && displayedTodos.length > 0 && (
            <ul aria-label="Tarefas" className="todo-list" aria-hidden={filteredTodos.length === 0 || undefined}>
              {displayedTodos.map((todo) => renderItem(todo, overdueIds.has(todo.id) && today === date,
                exitingIds.has(todo.id) && !matchesFilter(todo, filter, priorityFilter)))}
            </ul>
          )}
        </>
      )}
      {isMonth && status === 'ready' && (
        <MonthCalendar range={range} todos={todos} today={today} monthLabel={monthLabel} onOpenDay={onOpenDay} />
      )}
      {view === 'Semana' && !blockPartialList && status === 'ready' && (
        <WeekGrid
          days={weekDays}
          filteredTodos={filteredTodos}
          overdueIds={overdueIds}
          today={today}
          currentWeek={currentWeek}
          dropOverDay={dropOverDay}
          isDropTargetDay={isDropTargetDay}
          renderItem={renderItem}
        />
      )}
      {view === 'Semana' && status === 'ready' && todos.length === 0 && (
        <p className="week-empty-note">Nenhuma tarefa ainda nesta semana.</p>
      )}
      {updateError && <Alert as="p" role="alert" className="todo-error update-error">{updateError}</Alert>}
    </>
  );
}
