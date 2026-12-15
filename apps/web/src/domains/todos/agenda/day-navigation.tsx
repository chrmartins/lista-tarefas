import type { Todo } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { DayStrip } from './day-strip';
import { type AgendaView } from '../estado/filter-store';
import { localDate, shiftMonth } from '@/lib/dates';

/** Navegação da agenda: mês anterior/próximo, semana anterior/próxima ou a faixa de dias. */
export function DayNavigation({
  view, date, today, range, monthLabel, weekTodos, dropOverDay, canDropOnDay,
  onSetDate, onMoveDay, onSelectDay,
}: {
  view: AgendaView;
  date: string;
  today: string;
  range: { start: string; end: string } | undefined;
  monthLabel: string;
  weekTodos: Todo[] | undefined;
  dropOverDay: string | null;
  canDropOnDay: (day: string) => boolean;
  onSetDate: (date: string) => void;
  onMoveDay: (offset: number) => void;
  onSelectDay: (day: string) => void;
}) {
  const isMonth = view === 'Mês';
  return (
    <nav className="day-navigation" data-view={view} aria-label={isMonth ? 'Navegação do mês' : view === 'Semana' ? 'Navegação da semana' : 'Navegação do dia'}>
      {isMonth ? (
        <>
          <Button variant="ghost" disabled={!date} onClick={() => onSetDate(shiftMonth(date, -1))}>Mês anterior</Button>
          <time dateTime={range?.start.slice(0, 7)} aria-live="polite" className="month-title">{monthLabel || 'Carregando data…'}</time>
          <Button variant="ghost" disabled={!date} onClick={() => onSetDate(shiftMonth(date, 1))}>Próximo mês</Button>
          <Button variant="ghost" onClick={() => onSetDate(localDate())}>Este mês</Button>
        </>
      ) : view === 'Semana' ? (
        <>
          <Button variant="ghost" className="icon-button" aria-label="Semana anterior" disabled={!date} onClick={() => onMoveDay(-7)}><span aria-hidden="true">«</span></Button>
          <time dateTime={range?.start} aria-live="polite">
            {range ? `Semana de ${range.start.split('-').reverse().join('/')} a ${range.end.split('-').reverse().join('/')}` : 'Carregando data…'}
          </time>
          <Button variant="ghost" className="icon-button" aria-label="Próxima semana" disabled={!date} onClick={() => onMoveDay(7)}><span aria-hidden="true">»</span></Button>
          <Button variant="ghost" onClick={() => onSetDate(localDate())}>Esta semana</Button>
        </>
      ) : (
        <>
          <time className="sr-only" dateTime={date} aria-live="polite">{date ? date.split('-').reverse().join('/') : 'Carregando data…'}</time>
          <div className="day-strip-row">
            <Button variant="ghost" className="icon-button" aria-label="Semana anterior" disabled={!date} onClick={() => onMoveDay(-7)}><span aria-hidden="true">«</span></Button>
            {date ? (
              <DayStrip
                date={date}
                today={today}
                weekTodos={weekTodos}
                dropOverDay={dropOverDay}
                canDropOnDay={canDropOnDay}
                onSelect={onSelectDay}
              />
            ) : (
              // Antes de saber o dia (servidor e primeiro quadro), sete células vazias guardam o lugar da faixa: a tela não pula.
              <div className="day-strip" data-placeholder="" aria-hidden="true">
                {Array.from({ length: 7 }, (_, index) => <span key={index} className="day-strip-day" />)}
              </div>
            )}
            <Button variant="ghost" className="icon-button" aria-label="Próxima semana" disabled={!date} onClick={() => onMoveDay(7)}><span aria-hidden="true">»</span></Button>
            <Button variant="ghost" className="today-button" onClick={() => onSetDate(localDate())}>Hoje</Button>
          </div>
        </>
      )}
    </nav>
  );
}
