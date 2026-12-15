import { useId, useState, type RefObject } from 'react';
import { MAX_SEARCH_LENGTH, type TodoPriority } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { MenuButton } from '@/components/menu-button';
import { MONTH_NAMES } from '@/lib/dates';
import { FILTERS, type AgendaView, type TodoFilter } from '../estado/filter-store';

/** Barra da agenda: visão (Dia/Semana/Mês), menu de mês e ano, menu Filtros e campo de busca. */
export function AgendaBar({
  view, onSelectView, date, onOpenMonth,
  showFilters, filter, priorityFilter, activeFilters, onChangeFilter,
  searchText, onSearchText, searchRef, onSearch, onClearSearch,
}: {
  view: AgendaView;
  onSelectView: (view: AgendaView) => void;
  date: string;
  onOpenMonth: (value: string) => void;
  showFilters: boolean;
  filter: TodoFilter;
  priorityFilter: TodoPriority | 'Todas';
  activeFilters: number;
  onChangeFilter: (filter: TodoFilter, priority?: TodoPriority | 'Todas') => void;
  searchText: string;
  onSearchText: (text: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  onSearch: () => void;
  onClearSearch: () => void;
}) {
  const searchId = useId();
  const [yearDraft, setYearDraft] = useState<string | null>(null);

  function changeYear(value: string) {
    setYearDraft(value);
    if (/^\d{4}$/.test(value)) {
      onOpenMonth(`${value}-${date.slice(5, 7)}`);
      setYearDraft(null);
    }
  }

  return (
    <div className="agenda-bar">
      <div className="view-switch" role="group" aria-label="Visão da agenda">
        {(['Dia', 'Semana', 'Mês'] as const satisfies readonly AgendaView[]).map((option) => (
          <Button key={option} type="button" variant="filter" data-view={option} aria-pressed={view === option} onClick={() => onSelectView(option)}>
            {option}
          </Button>
        ))}
      </div>
      <div className="agenda-bar-end">
        {/* Mês e ano saem da barra: o botão mostra o mês aberto e abre os dois campos. */}
        <MenuButton
          className="month-menu"
          accessibleLabel={`Mês e ano${date ? `: ${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}` : ''}`}
          label={date ? `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}` : 'Mês e ano'}
        >
          <div className="month-picker" role="group" aria-label="Mês e ano">
            <label>
              <span className="sr-only">Mês</span>
              <Select value={date.slice(5, 7)} disabled={!date} onChange={(event) => onOpenMonth(`${date.slice(0, 4)}-${event.target.value}`)}>
                {MONTH_NAMES.map((name, index) => (
                  <option key={name} value={String(index + 1).padStart(2, '0')}>{name}</option>
                ))}
              </Select>
            </label>
            <label>
              <span className="sr-only">Ano</span>
              <Input
                className="month-year"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={yearDraft ?? date.slice(0, 4)}
                disabled={!date}
                onChange={(event) => changeYear(event.target.value)}
                onBlur={() => setYearDraft(null)}
              />
            </label>
          </div>
        </MenuButton>
        {showFilters ? (
          <MenuButton
            className="filters-menu"
            accessibleLabel={activeFilters > 0 ? `Filtros (${activeFilters} ${activeFilters === 1 ? 'ativo' : 'ativos'})` : undefined}
            label={<>Filtros{activeFilters > 0 && <span className="menu-count" aria-hidden="true">{activeFilters}</span>}</>}
          >
            <div className="todo-filters" role="group" aria-label="Filtrar tarefas">
              {FILTERS.map((option) => (
                <Button
                  key={option}
                  type="button"
                  variant="filter"
                  aria-pressed={filter === option}
                  onClick={() => onChangeFilter(option)}
                >
                  {filter === option && (
                    <span className="filter-selected-mark" aria-hidden="true">✓</span>
                  )}
                  {option}
                </Button>
              ))}
            </div>
            <label className="priority-filter">
              <span className="sr-only">Filtrar importância</span>
              <Select value={priorityFilter} onChange={(event) => onChangeFilter(filter, event.target.value as TodoPriority | 'Todas')}>
                <option value="Todas">Importância: todas</option>
                <option value="alta">Alta</option>
                <option value="media">Média</option>
                <option value="baixa">Baixa</option>
              </Select>
            </label>
          </MenuButton>
        ) : (
          // Fora de uso, um Filtros invisível e fora do teclado guarda o lugar: o mês não pula quando o de verdade aparece.
          <div className="filters-slot" aria-hidden="true" inert>
            <MenuButton className="filters-menu" label="Filtros">{null}</MenuButton>
          </div>
        )}
        <div className="search-field">
          <label htmlFor={searchId} className="sr-only">Buscar tarefas</label>
          <Input
            id={searchId}
            ref={searchRef}
            type="text"
            className="search-input"
            autoComplete="off"
            maxLength={MAX_SEARCH_LENGTH}
            placeholder="Buscar tarefas"
            value={searchText}
            onChange={(event) => onSearchText(event.target.value.slice(0, MAX_SEARCH_LENGTH))}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onSearch();
              } else if (event.key === 'Escape' && searchText) {
                event.preventDefault();
                onSearchText('');
              }
            }}
          />
          {searchText && (
            <Button variant="ghost" className="search-clear" aria-label="Limpar busca" onClick={onClearSearch}>
              <span aria-hidden="true">×</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
