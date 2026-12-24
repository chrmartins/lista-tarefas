import type { Todo } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { DayStrip } from './day-strip';
import { type AgendaView } from '../estado/filter-store';
import { localDate, shiftMonth } from '@/lib/dates';
import { CELULAR, useMedia } from '@/lib/use-media';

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
  const celular = useMedia(CELULAR);
  const anterior = <Button variant="ghost" className="icon-button day-previous" aria-label="Semana anterior" disabled={!date} onClick={() => onMoveDay(-7)}><span aria-hidden="true">‹</span></Button>;
  const proxima = <Button variant="ghost" className="icon-button day-next" aria-label="Próxima semana" disabled={!date} onClick={() => onMoveDay(7)}><span aria-hidden="true">›</span></Button>;
  // "Hoje" só se vê fora do dia de hoje (o CSS esconde pelo `data-atual`).
  const hoje = <Button variant="ghost" className="today-button" data-atual={date === today || undefined} onClick={() => onSetDate(localDate())}>Hoje</Button>;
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
          {/* No computador as setas ladeiam a faixa; no celular, que não tem largura para elas, vêm numa linha abaixo. */}
          <div className="day-strip-row">
            {!celular && anterior}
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
            {!celular && proxima}
            {!celular && hoje}
          </div>
          {celular && <div className="day-steps">{anterior}{hoje}{proxima}</div>}
        </>
      )}
    </nav>
  );
}
