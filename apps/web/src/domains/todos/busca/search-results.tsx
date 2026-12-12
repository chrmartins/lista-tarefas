import { SEARCH_LIMIT, type Todo } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { EmptyIllustration } from '../tarefa/todo-art';
import { formatCount, PRIORITY_LABEL } from '../lib/todo-utils';
import { formatPlannedDate } from '@/lib/dates';
import { SEARCH_ERROR, type useTodoSearch } from './use-todo-search';

/** Resultados da busca no servidor: carregando, erro, vazio ou a lista clicável. */
export function SearchResults({ search, searchTerm, activeFilters, onOpen }: {
  search: ReturnType<typeof useTodoSearch>;
  searchTerm: string;
  activeFilters: number;
  onOpen: (todo: Todo) => void;
}) {
  const searchCounter = search.total > SEARCH_LIMIT
    ? `mostrando ${formatCount(SEARCH_LIMIT)} de ${formatCount(search.total)}`
    : `${formatCount(search.total)} ${search.total === 1 ? 'resultado' : 'resultados'}`;

  return (
    <section className="search-results-area" aria-label="Busca">
      {search.status === 'pending' && <p role="status" className="search-status">Buscando…</p>}
      {search.status === 'error' && <Alert as="p" role="alert" className="todo-error">{SEARCH_ERROR}</Alert>}
      {search.status === 'ready' && search.items.length === 0 && (
        <div className="empty-state filtered-empty">
          <EmptyIllustration filtered />
          <p>Nenhuma tarefa encontrada para «{searchTerm}»</p>
          {activeFilters > 0 && <span>Há filtros ativos: experimente outra opção em Filtros.</span>}
        </div>
      )}
      {search.status === 'ready' && search.items.length > 0 && (
        <>
          <div className="list-heading">
            <h3>Resultados</h3>
            <span role="status" className="task-count">{searchCounter}</span>
          </div>
          <ul aria-label="Resultados da busca" className="search-results">
            {search.items.map((item) => (
              <li key={item.id}>
                <button type="button" className="search-result" onClick={() => onOpen(item)}>
                  <span className="search-result-title">{item.title}</span>
                  <span className="search-result-meta">
                    <span>{formatPlannedDate(item.plannedDate)}</span>
                    <span className="search-result-priority" data-priority={item.priority}>
                      {item.priority === 'alta' && <span aria-hidden="true">▲ </span>}{PRIORITY_LABEL[item.priority]}
                    </span>
                    {item.done && <span className="search-result-done">Concluída</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
