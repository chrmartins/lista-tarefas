import { useId, useState, type RefObject } from 'react';
import { MAX_SEARCH_LENGTH, type TodoPriority } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SelectField } from '@/components/select-field';
import { MenuButton } from '@/components/menu-button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { MONTH_NAMES } from '@/lib/dates';
import { FILTERS, type AgendaView, type TodoFilter } from '../estado/filter-store';

/** Barra da agenda: visão (Dia/Semana/Mês), menu de mês e ano, menu Filtros e campo de busca. */
const MONTH_OPTIONS = MONTH_NAMES.map((name, index) => ({ value: String(index + 1).padStart(2, '0'), label: name }));
const PRIORITY_FILTER_OPTIONS = [
  { value: 'Todas', label: 'Importância: todas' }, { value: 'alta', label: 'Alta' }, { value: 'media', label: 'Média' }, { value: 'baixa', label: 'Baixa' },
];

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
      <ToggleGroup className="view-switch" aria-label="Visão da agenda" value={[view]} onValueChange={([next]) => { if (next) onSelectView(next as AgendaView); }}>
        {(['Dia', 'Semana', 'Mês'] as const satisfies readonly AgendaView[]).map((option) => (
          <ToggleGroupItem key={option} value={option} data-view={option}>
            {option}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {/* Ao lado da visão: o botão mostra o mês em exibição e abre os campos de mês e ano. */}
      <MenuButton
        className="month-menu"
        accessibleLabel={`Mês e ano${date ? `: ${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}` : ''}`}
        label={date ? `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}` : 'Mês e ano'}
      >
        <div className="month-picker" role="group" aria-label="Mês e ano">
          <div>
            <SelectField
              aria-label="Mês"
              value={date.slice(5, 7)}
              disabled={!date}
              options={MONTH_OPTIONS}
              onValueChange={(month) => onOpenMonth(`${date.slice(0, 4)}-${month}`)}
            />
          </div>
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
      <div className="agenda-bar-end">
        {showFilters ? (
          <MenuButton
            className="filters-menu"
            accessibleLabel={activeFilters > 0 ? `Filtros (${activeFilters} ${activeFilters === 1 ? 'ativo' : 'ativos'})` : undefined}
            label={<>Filtros{activeFilters > 0 && <span className="menu-count" aria-hidden="true">{activeFilters}</span>}</>}
          >
            <ToggleGroup className="todo-filters" aria-label="Filtrar tarefas" value={[filter]} onValueChange={([next]) => { if (next) onChangeFilter(next as TodoFilter); }}>
              {FILTERS.map((option) => (
                <ToggleGroupItem key={option} value={option} variant="outline">
                  {filter === option && (
                    <span className="filter-selected-mark" aria-hidden="true">✓</span>
                  )}
                  {option}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <div className="priority-filter">
              <SelectField
                aria-label="Filtrar importância"
                value={priorityFilter}
                options={PRIORITY_FILTER_OPTIONS}
                onValueChange={(priority) => onChangeFilter(filter, priority as TodoPriority | 'Todas')}
              />
            </div>
          </MenuButton>
        ) : (
          // Fora de uso, um Filtros invisível e fora do teclado guarda o lugar: o mês não pula quando o de verdade aparece.
          <div className="filters-slot" aria-hidden="true" inert>
            <MenuButton className="filters-menu" label="Filtros">{null}</MenuButton>
          </div>
        )}
        <div className="search-field">
          <label htmlFor={searchId} className="sr-only">Buscar tarefas</label>
          <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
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
