import { useEffect, useRef } from 'react';
import type { Todo } from '@lista-tarefas/contracts';
import { shiftDate, weekdayOf, weekRange } from './filter-store';

const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const SHORT_WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Texto do campo de nova tarefa: "O que você vai fazer na quinta?" ("no" para sábado e domingo). */
export function newTodoPlaceholder(date: string): string {
  if (!date) return 'O que você vai fazer?';
  const weekday = weekdayOf(date);
  const name = WEEKDAYS[weekday].replace('-feira', '');
  return `O que você vai fazer ${weekday === 0 || weekday === 6 ? 'no' : 'na'} ${name}?`;
}

/**
 * Faixa de dias: segunda a domingo da semana do dia aberto. `weekTodos` é `undefined`
 * enquanto a semana não carregou (ou falhou): os dias aparecem sem contagem nem marca.
 */
export function DayStrip({ date, today, weekTodos, dropOverDay = null, canDropOnDay, onSelect }: {
  date: string;
  today: string;
  weekTodos: Todo[] | undefined;
  dropOverDay?: string | null;
  canDropOnDay?: (day: string) => boolean;
  onSelect: (day: string) => void;
}) {
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Na faixa rolável (celular), traz o dia aberto para o centro; sem animação com movimento reduzido.
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    selectedRef.current?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [date]);
  const { start } = weekRange(date);
  const days = Array.from({ length: 7 }, (_, index) => shiftDate(start, index));
  return (
    <div className="day-strip" role="group" aria-label="Faixa de dias">
      {days.map((day) => {
        const weekday = weekdayOf(day);
        const items = weekTodos?.filter((todo) => todo.plannedDate === day);
        const high = Boolean(items?.some((todo) => todo.priority === 'alta' && !todo.done));
        const label = `${WEEKDAYS[weekday]}, ${day.split('-').reverse().join('/')}`
          + (items ? `: ${items.length} ${items.length === 1 ? 'tarefa' : 'tarefas'}${high ? ', com tarefa de alta importância pendente' : ''}` : '');
        return (
          <button
            key={day}
            ref={day === date ? selectedRef : undefined}
            type="button"
            className="day-strip-day"
            data-high={high || undefined}
            data-empty={items?.length === 0 || undefined}
            data-today={day === today || undefined}
            data-drop-day={day}
            data-drop-target={canDropOnDay?.(day) || undefined}
            data-drop-over={dropOverDay === day || undefined}
            aria-label={label}
            aria-pressed={day === date}
            aria-current={day === today ? 'date' : undefined}
            onClick={() => onSelect(day)}
          >
            <span className="day-strip-weekday" aria-hidden="true">{SHORT_WEEKDAYS[weekday]}</span>
            <span className="day-strip-number" aria-hidden="true">{Number(day.slice(8))}</span>
            {items && <span className="day-strip-count" aria-hidden="true">{items.length.toLocaleString('pt-BR')}</span>}
            {high && <span className="day-strip-high" aria-hidden="true">▲</span>}
          </button>
        );
      })}
    </div>
  );
}
