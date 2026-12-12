import type { Todo } from '@lista-tarefas/contracts';
import { formatCount, monthCells } from '../lib/todo-utils';

/** Calendário do mês: um botão por dia com concluídas/total e a marca de alta importância pendente. */
export function MonthCalendar({ range, todos, today, monthLabel, onOpenDay }: {
  range: { start: string; end: string } | undefined;
  todos: Todo[];
  today: string;
  monthLabel: string;
  onOpenDay: (day: string) => void;
}) {
  const cells = range ? monthCells(range, todos) : [];
  return (
    <>
      {todos.length === 0 && <p className="week-empty-note">Nenhuma tarefa neste mês.</p>}
      <div className="month-grid" role="group" aria-label={`Calendário de ${monthLabel}`}>
        {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((name) => (
          <span key={name} className="month-weekday" aria-hidden="true">{name}</span>
        ))}
        {cells.map((cell, index) => cell ? (
          <button
            key={cell.day}
            type="button"
            className="month-day"
            data-high={cell.high || undefined}
            data-today={cell.day === today || undefined}
            aria-label={`${cell.day.split('-').reverse().join('/')}: ${cell.total} ${cell.total === 1 ? 'tarefa' : 'tarefas'}, ${cell.done} ${cell.done === 1 ? 'concluída' : 'concluídas'}${cell.high ? ', com tarefa de alta importância pendente' : ''}`}
            onClick={() => onOpenDay(cell.day)}
          >
            <span className="month-day-number" aria-hidden="true">{Number(cell.day.slice(8))}</span>
            {cell.total > 0 && <span className="month-day-count" aria-hidden="true">{formatCount(cell.done)}/{formatCount(cell.total)}</span>}
            {cell.high && <span className="month-day-high" aria-hidden="true">▲ alta</span>}
          </button>
        ) : <span key={`vazio-${index}`} className="month-blank" aria-hidden="true" />)}
      </div>
      <p className="month-legend">Em cada dia: concluídas/total. ▲ alta marca tarefa de alta importância pendente. Os filtros não alteram o calendário.</p>
    </>
  );
}
