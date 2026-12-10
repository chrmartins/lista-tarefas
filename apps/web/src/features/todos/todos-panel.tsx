'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type AnimationEvent, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { finalCreateTodoSchema, INVALID_TITLE_MESSAGE, MAX_SEARCH_LENGTH, SEARCH_LIMIT, type CreateTodoInput, type Todo, type TodoPriority, type UpdateTodoInput } from '@lista-tarefas/contracts';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { TodoDetails, type SaveResult } from './todo-details';
import { DeleteConfirm } from './delete-confirm';
import { DayStrip, newTodoPlaceholder } from './day-strip';
import { MenuButton } from './menu-button';
import { DELETE_ERROR, LOAD_ERROR, UPDATE_ERROR, useTodos, useWeekTodos } from './use-todos';
import { SEARCH_ERROR, useTodoSearch } from './use-todo-search';
import { formatDropTargetLabel, useTodoDrag } from './use-todo-drag';
import { FILTERS, localDate, monthRange, shiftDate, shiftMonth, useTodoFilter, weekdayOf, weekRange, type AgendaView, type TodoFilter } from './filter-store';

/** Tempo do aviso na tela; hover ou foco dentro dele pausam, e ao sair ele recomeça inteiro. */
const NOTICE_MS = 8000;
/** Teto desde a exclusão: o servidor só restaura por 60 s, e sobram 10 s para relógio e latência. */
const UNDO_MAX_MS = 50_000;

/** Aviso do painel: a última exclusão desfazível, a confirmação do desfazer ou um erro do servidor. */
type Notice = { kind: 'deleted'; id: number; title: string } | { kind: 'restored' } | { kind: 'error'; text: string };

const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function matchesFilter(todo: Todo, filter: TodoFilter, priority: TodoPriority | 'Todas') {
  return (filter === 'Todas' || (filter === 'Concluídas' ? todo.done : !todo.done))
    && (priority === 'Todas' || todo.priority === priority);
}

function formatPlannedDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR');
}

const PRIORITY_LABEL: Record<TodoPriority, string> = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

const PRIORITY_ORDER: Record<TodoPriority, number> = { alta: 0, media: 1, baixa: 2 };

/** Contagens com separador de milhar (1.284), como o resto da interface em pt-BR. */
const formatCount = (value: number) => value.toLocaleString('pt-BR');

function EmptyIllustration({ filtered = false }: { filtered?: boolean }) {
  return (
    <svg className="empty-art" viewBox="0 0 128 96" aria-hidden="true" focusable="false">
      <path className="empty-art-shadow" d="M22 77c0-7 19-13 42-13s42 6 42 13-19 13-42 13-42-6-42-13Z" />
      <path className="empty-art-paper" d="M39 13h39l14 14v45H39z" />
      <path className="empty-art-fold" d="M78 13v15h14" />
      <path className="empty-art-line" d="M49 42h24M49 52h31M49 62h20" />
      <circle className="empty-art-spark" cx="30" cy="27" r="5" />
      <path className="empty-art-mark" d={filtered ? 'm99 37 10 10m0-10L99 47' : 'm96 40 5 5 10-12'} />
    </svg>
  );
}

function LoadingSkeleton() {
  return (
    <div className="todo-skeleton" aria-hidden="true">
      <span className="skeleton-row"><i /><b /></span>
      <span className="skeleton-row"><i /><b /></span>
      <span className="skeleton-row"><i /><b /></span>
    </div>
  );
}

export function TodosPanel({ includeOverdue = false }: { includeOverdue?: boolean } = {}) {
  const { date, today, view, setDate, setView, filter, setFilter, priorityFilter, setPriorityFilter } = useTodoFilter();
  const isMonth = view === 'Mês';
  const range = date ? (view === 'Semana' ? weekRange(date) : isMonth ? monthRange(date) : undefined) : undefined;
  const { todos, overdueIds, status, submitting, error, addTodo, updateTodo, removeTodo, restoreTodo, updatingIds, updateError } = useTodos({ includeOverdue: includeOverdue && !isMonth, range });
  const weekTodos = useWeekTodos(view === 'Dia');
  const { register, getValues, setValue, setError, clearErrors, reset, formState: { errors } } = useForm<CreateTodoInput>({
    defaultValues: { title: '', plannedDate: date, priority: 'media' },
  });
  const formError = errors.title?.message ?? error;
  const currentWeek = Boolean(range && today && range.start <= today && today <= range.end);
  const blockPartialList = includeOverdue && !isMonth && (view === 'Semana' ? currentWeek : date === today) && status !== 'ready';
  const [searchText, setSearchText] = useState('');
  const searchTerm = searchText.trim();
  const searching = searchTerm !== '';
  const search = useTodoSearch({ texto: searchText, status: filter, priority: priorityFilter });
  const searchRef = useRef<HTMLInputElement>(null);
  // No modo busca o menu Filtros fica à vista sempre: o servidor filtra e um filtro pode zerar a lista.
  const showFilters = searching || (!blockPartialList && !isMonth && todos.length > 0);
  const activeFilters = (filter === 'Todas' ? 0 : 1) + (priorityFilter === 'Todas' ? 0 : 1);
  const filterRef = useRef<TodoFilter>(filter);
  const priorityFilterRef = useRef(priorityFilter);
  const dateRef = useRef(date);
  const todosRef = useRef(todos);
  const [yearDraft, setYearDraft] = useState<string | null>(null);
  const [createdIds, setCreatedIds] = useState<Set<number>>(() => new Set());
  const [exitingIds, setExitingIds] = useState<Set<number>>(() => new Set());
  const [openId, setOpenId] = useState<number | null>(null);
  // Confirmação de exclusão aberta pela lixeira da linha (CA-11).
  const [rowDeleteId, setRowDeleteId] = useState<number | null>(null);
  // Pedido de sair do painel aberto com edição suja: `to` é a tarefa a abrir (null = só fechar).
  const [leave, setLeave] = useState<{ from: number; to: number | null } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [noticeHover, setNoticeHover] = useState(false);
  const [noticeFocus, setNoticeFocus] = useState(false);
  const undoRef = useRef<HTMLButtonElement>(null);
  const checkboxRefs = useRef(new Map<number, HTMLInputElement>());
  const editDirty = useRef(false);
  const pendingFocus = useRef<{ id: number; target: 'panel' | 'button' | 'checkbox' } | null>(null);
  const panelRefs = useRef(new Map<number, HTMLElement>());
  const buttonRefs = useRef(new Map<number, HTMLButtonElement>());
  const deleteRefs = useRef(new Map<number, HTMLButtonElement>());
  const itemRefs = useRef(new Map<number, HTMLLIElement>());
  const previousRects = useRef(new Map<number, DOMRect>());
  const movements = useRef(new Set<Animation>());
  const inputId = useId();
  const panelBaseId = useId();
  const errorId = useId();
  const dateId = useId();
  const dateErrorId = useId();
  const priorityId = useId();
  const searchId = useId();
  const {
    draggingId,
    dropOverDay,
    dragChip,
    chipRef,
    chipBodyRef,
    handleItemPointerDown,
  } = useTodoDrag({
    updatingIds,
    isDirtyEditing: (id) => openId === id && editDirty.current,
    onDropTodo: (todo, targetDay) => { void rescheduleTodo(todo, targetDay); },
  });
  const filteredTodos = todos.filter((todo) => matchesFilter(todo, filter, priorityFilter));
  const displayedTodos = todos.filter((todo) => matchesFilter(todo, filter, priorityFilter) || exitingIds.has(todo.id))
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt));
  const draggingTodo = draggingId !== null ? todos.find((todo) => todo.id === draggingId) ?? null : null;
  const isDropTargetDay = (day: string) => Boolean(draggingTodo && !updatingIds.has(draggingTodo.id) && draggingTodo.plannedDate !== day);
  const weekDays = range ? Array.from({ length: 7 }, (_, index) => shiftDate(range.start, index)) : [];

  useEffect(() => {
    setValue('plannedDate', date);
    clearErrors('plannedDate');
  }, [date, setValue, clearErrors]);

  const noticePaused = noticeHover || noticeFocus;
  useEffect(() => {
    if (!notice || noticePaused) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, noticePaused]);

  // Teto desde a exclusão, mesmo com hover/foco ou tentativas de desfazer que falharam.
  const undoableNotice = notice?.kind === 'deleted' ? notice : null;
  useEffect(() => {
    if (!undoableNotice) return;
    const timer = setTimeout(() => setNotice(null), UNDO_MAX_MS);
    return () => clearTimeout(timer);
  }, [undoableNotice]);

  useEffect(() => {
    if (notice) return;
    setNoticeHover(false);
    setNoticeFocus(false);
    setRestoreError(null);
  }, [notice]);

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!preference) return;
    const onChange = () => {
      if (preference.matches) {
        for (const animation of movements.current) animation.cancel();
        movements.current.clear();
        setExitingIds(new Set());
        setCreatedIds(new Set());
      }
    };
    preference.addEventListener('change', onChange);
    const activeMovements = movements.current;
    return () => {
      preference.removeEventListener('change', onChange);
      for (const animation of activeMovements) animation.cancel();
      activeMovements.clear();
    };
  }, []);

  useEffect(() => {
    const pending = pendingFocus.current;
    if (pending?.target === 'checkbox' && !checkboxRefs.current.has(pending.id) && todos.some((todo) => todo.id === pending.id)) {
      // A tarefa voltou, mas o filtro a esconde: o foco vai ao campo de nova tarefa.
      pendingFocus.current = null;
      document.getElementById(inputId)?.focus();
      return;
    }
    const element = pending && (pending.target === 'panel' ? panelRefs : pending.target === 'checkbox' ? checkboxRefs : buttonRefs).current.get(pending.id);
    if (!element) return;
    pendingFocus.current = null;
    element.focus();
  });

  useLayoutEffect(() => {
    filterRef.current = filter;
    priorityFilterRef.current = priorityFilter;
    dateRef.current = date;
    todosRef.current = todos;
    const oldRects = previousRects.current;
    previousRects.current = new Map();
    for (const [id, element] of itemRefs.current) {
      const previous = oldRects.get(id);
      if (!previous || !element.isConnected || element.dataset.exiting === 'true') continue;
      const next = element.getBoundingClientRect();
      const delta = previous.top - next.top;
      if (delta && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const animation = element.animate(
          [{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }],
          { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
        movements.current.add(animation);
        void animation.finished.then(
          () => movements.current.delete(animation),
          () => movements.current.delete(animation),
        );
      }
    }
  });

  function rememberPositions() {
    previousRects.current = new Map(
      [...itemRefs.current].map(([id, element]) => [id, element.getBoundingClientRect()]),
    );
  }

  async function submitTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const values = getValues();
    const parsed = finalCreateTodoSchema.safeParse(values);
    if (!parsed.success) {
      if (!finalCreateTodoSchema.shape.title.safeParse(values.title).success) {
        setError('title', { type: 'validate', message: INVALID_TITLE_MESSAGE });
      }
      if (!finalCreateTodoSchema.shape.plannedDate.safeParse(values.plannedDate).success) {
        setError('plannedDate', { type: 'validate', message: 'Informe uma data válida.' });
      }
      return;
    }
    clearErrors();
    const created = await addTodo(parsed.data, (confirmed) => {
      if (parsed.data.plannedDate === dateRef.current && !todosRef.current.some((todo) => todo.id === confirmed.id) &&
          !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        setCreatedIds((current) => new Set(current).add(confirmed.id));
      }
    });
    if (created) {
      reset({ title: '', plannedDate: dateRef.current, priority: 'media' });
    }
  }

  function changeFilter(nextFilter: TodoFilter, nextPriority = priorityFilter) {
    if (nextFilter === filter && nextPriority === priorityFilter) return;
    if (searching) {
      // Na busca quem filtra é o servidor: nada de saída animada da agenda.
      setFilter(nextFilter);
      setPriorityFilter(nextPriority);
      return;
    }
    rememberPositions();
    filterRef.current = nextFilter;
    priorityFilterRef.current = nextPriority;
    const leaving = todos.filter(
      (todo) => matchesFilter(todo, filter, priorityFilter) && !matchesFilter(todo, nextFilter, nextPriority),
    );
    setExitingIds((current) => {
      const next = new Set([...current].filter((id) =>
        !todos.some((todo) => todo.id === id && matchesFilter(todo, nextFilter, nextPriority)),
      ));
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        for (const todo of leaving) next.add(todo.id);
      }
      return next;
    });
    setFilter(nextFilter);
    setPriorityFilter(nextPriority);
  }

  function finishExit(event: AnimationEvent<HTMLLIElement>, id: number) {
    if (event.currentTarget !== event.target) return;
    rememberPositions();
    setExitingIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }

  async function handleToggle(todo: Todo, done: boolean) {
    const updated = await updateTodo(todo.id, { done }, (confirmed) => {
      rememberPositions();
      if (matchesFilter(todo, filterRef.current, priorityFilterRef.current) && !matchesFilter(confirmed, filterRef.current, priorityFilterRef.current) &&
          !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        setExitingIds((current) => new Set(current).add(todo.id));
      }
    });
    if (!updated) previousRects.current.clear();
  }

  function openMonth(value: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value) || value.startsWith('0000')) return;
    setSearchText('');
    setView('Mês');
    setDate(`${value}-01`);
  }

  function changeYear(value: string) {
    setYearDraft(value);
    if (/^\d{4}$/.test(value)) {
      openMonth(`${value}-${date.slice(5, 7)}`);
      setYearDraft(null);
    }
  }

  function toggleDetails(id: number) {
    if (openId !== null && editDirty.current) {
      setLeave({ from: openId, to: openId === id ? null : id });
      return;
    }
    applyToggle(id);
  }

  function discardLeave() {
    if (!leave) return;
    const { to, from } = leave;
    setLeave(null);
    editDirty.current = false;
    applyToggle(to ?? from);
  }

  async function saveDetails(todo: Todo, changes: UpdateTodoInput): Promise<SaveResult> {
    let message: string | null = null;
    const ok = await updateTodo(todo.id, changes, undefined, (text) => { message = text; });
    if (!ok) return { ok: false, message: message ?? UPDATE_ERROR };
    if ('plannedDate' in changes && changes.plannedDate && changes.plannedDate !== date) {
      // A tela segue a tarefa: abre o Dia novo com o painel em leitura.
      pendingFocus.current = { id: todo.id, target: 'panel' };
      setDate(changes.plannedDate);
    }
    return { ok: true };
  }

  async function undoDelete(deleted: { id: number }) {
    let message: string | null = null;
    let closes = false;
    rememberPositions();
    setRestoreError(null);
    const restored = await restoreTodo(deleted.id, (text, shouldClose) => { message = text; closes = shouldClose; });
    if (!restored) {
      previousRects.current.clear();
      if (closes) {
        setNotice({ kind: 'error', text: message ?? '' });
      } else {
        setRestoreError(message);
        undoRef.current?.focus();
      }
      return;
    }
    setNotice({ kind: 'restored' });
    if (view !== 'Mês' && restored.plannedDate >= (range?.start ?? date) && restored.plannedDate <= (range?.end ?? date)) {
      pendingFocus.current = { id: restored.id, target: 'checkbox' };
    } else {
      document.getElementById(inputId)?.focus();
    }
  }

  async function deleteDetails(todo: Todo): Promise<SaveResult> {
    let message: string | null = null;
    rememberPositions();
    const ok = await removeTodo(todo.id, (text) => { message = text; });
    if (!ok) {
      previousRects.current.clear();
      return { ok: false, message: message ?? DELETE_ERROR };
    }
    setOpenId(null);
    setRowDeleteId(null);
    setLeave(null);
    editDirty.current = false;
    pendingFocus.current = null;
    setRestoreError(null);
    setNotice({ kind: 'deleted', id: todo.id, title: todo.title });
    document.getElementById(inputId)?.focus();
    return { ok: true };
  }

  function applyToggle(id: number) {
    if (openId === id) {
      setOpenId(null);
      pendingFocus.current = { id, target: 'button' };
    } else {
      setOpenId(id);
      pendingFocus.current = { id, target: 'panel' };
    }
  }

  function showDetailsInDay(todo: Todo) {
    openDay(todo.plannedDate);
    setOpenId(todo.id);
    pendingFocus.current = { id: todo.id, target: 'panel' };
  }

  function openSearchResult(todo: Todo) {
    setSearchText('');
    setOpenId(null);
    pendingFocus.current = { id: todo.id, target: 'checkbox' };
    openDay(todo.plannedDate);
  }

  function clearSearch() {
    setSearchText('');
    searchRef.current?.focus();
  }

  const searchCounter = search.total > SEARCH_LIMIT
    ? `mostrando ${formatCount(SEARCH_LIMIT)} de ${formatCount(search.total)}`
    : `${formatCount(search.total)} ${search.total === 1 ? 'resultado' : 'resultados'}`;

  function openDay(day: string) {
    setView('Dia');
    setDate(day);
  }

  const monthCells = range && isMonth ? (() => {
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
  })() : [];
  const monthLabel = range && isMonth
    ? new Date(Number(range.start.slice(0, 4)), Number(range.start.slice(5, 7)) - 1, 1)
      .toLocaleDateString('pt-BR', { month: 'long' }).replace(/^./, (letter) => letter.toUpperCase()) + ` de ${range.start.slice(0, 4)}`
    : '';

  // A data escolhida no campo abre esse dia (ano com 4 dígitos, para não
  // pular de ano enquanto a pessoa ainda digita).
  function openPlannedDate(value: string) {
    if (/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) && value !== date) setDate(value);
  }

  function moveDay(offset: number) {
    setDate(shiftDate(date, offset));
  }

  async function rescheduleTodo(todo: Todo, targetDay: string) {
    if (todo.plannedDate === targetDay) return;
    const updated = await updateTodo(todo.id, { plannedDate: targetDay }, () => {
      rememberPositions();
      if (view === 'Semana') previousRects.current.delete(todo.id);
    });
    if (!updated) {
      previousRects.current.clear();
      return;
    }
    if (openId === todo.id && targetDay !== dateRef.current) {
      setOpenId(null);
      setRowDeleteId(null);
      setLeave(null);
      editDirty.current = false;
    }
  }

  function renderTodoItem(todo: Todo, isOverdue: boolean, exiting = false) {
    const detailsId = `${panelBaseId}-${todo.id}`;
    const expanded = view === 'Dia' && openId === todo.id;
    const canDrag = (view === 'Dia' || view === 'Semana') && !exiting && !updatingIds.has(todo.id) && rowDeleteId !== todo.id;
    return (
      <li
        key={todo.id}
        ref={(element) => {
          if (element) itemRefs.current.set(todo.id, element);
          else itemRefs.current.delete(todo.id);
        }}
        className={`todo-item${todo.done ? ' is-done' : ''}${createdIds.has(todo.id) ? ' is-entering' : ''}${exiting ? ' is-exiting' : ''}`}
        data-draggable={canDrag || undefined}
        data-dragging={draggingId === todo.id || undefined}
        data-exiting={exiting || undefined}
        aria-hidden={exiting || undefined}
        onPointerDown={(event) => handleItemPointerDown(event, todo, canDrag)}
        onClick={(event) => {
          if (view === 'Dia' && !exiting && event.target === event.currentTarget) toggleDetails(todo.id);
        }}
        onAnimationEnd={(event) => {
          if (event.target !== event.currentTarget) return;
          if (exiting) finishExit(event, todo.id);
          if (event.animationName === 'todo-enter') {
            setCreatedIds((current) => {
              const next = new Set(current);
              next.delete(todo.id);
              return next;
            });
          }
        }}
      >
        <input
          type="checkbox"
          ref={(element) => {
            if (element) checkboxRefs.current.set(todo.id, element);
            else checkboxRefs.current.delete(todo.id);
          }}
          aria-label={todo.title}
          checked={todo.done}
          disabled={updatingIds.has(todo.id) || exiting}
          onChange={(event) => void handleToggle(todo, event.target.checked)}
        />
        {todo.title}
        <div className="todo-actions">
          <button
            type="button"
            ref={(element) => {
              if (element) buttonRefs.current.set(todo.id, element);
              else buttonRefs.current.delete(todo.id);
            }}
            className="todo-details-button"
            aria-label={`Detalhes de ${todo.title}${todo.description ? ' (com descrição)' : ''}`}
            aria-expanded={expanded}
            aria-controls={expanded ? detailsId : undefined}
            data-has-description={todo.description ? true : undefined}
            disabled={exiting}
            onClick={() => (view === 'Dia' ? toggleDetails(todo.id) : showDetailsInDay(todo))}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path className="sheet" d="M5 2.5h7l3.5 3.5v11a1 1 0 0 1-1 1h-9.5a1 1 0 0 1-1-1v-13.5a1 1 0 0 1 1-1Z" />
              {todo.description && <path className="lines" d="M7 9.5h6M7 12.5h6M7 15h3.5" />}
            </svg>
            <svg className="chevron" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
              <path d={expanded ? 'm2 6.5 3-3 3 3' : 'm2 3.5 3 3 3-3'} />
            </svg>
          </button>
          {view === 'Dia' && (
            <button
              type="button"
              ref={(element) => {
                if (element) deleteRefs.current.set(todo.id, element);
                else deleteRefs.current.delete(todo.id);
              }}
              className="todo-row-delete"
              aria-label={`Excluir ${todo.title}`}
              disabled={updatingIds.has(todo.id) || exiting}
              onClick={() => setRowDeleteId(todo.id)}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <path d="M4 6h12M8 6V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V6M5.5 6l.7 10a1.5 1.5 0 0 0 1.5 1.4h4.6a1.5 1.5 0 0 0 1.5-1.4l.7-10M8.5 9v5.5M11.5 9v5.5" />
              </svg>
            </button>
          )}
          <select
            aria-label={`Importância de ${todo.title}`}
            data-priority={todo.priority}
            value={todo.priority}
            disabled={updatingIds.has(todo.id) || exiting}
            onChange={(event) => {
              rememberPositions();
              void updateTodo(todo.id, { priority: event.target.value as TodoPriority });
            }}
          >
            <option value="alta">Alta</option>
            <option value="media">Média</option>
            <option value="baixa">Baixa</option>
          </select>
        </div>
        {isOverdue && (
          <span className="todo-overdue-label">Atrasada desde {formatPlannedDate(todo.plannedDate)}</span>
        )}
        {view === 'Dia' && rowDeleteId === todo.id && !expanded && !exiting && (
          <DeleteConfirm
            className="todo-row-confirm"
            onConfirm={() => deleteDetails(todo)}
            onCancel={() => {
              setRowDeleteId(null);
              deleteRefs.current.get(todo.id)?.focus();
            }}
          />
        )}
        {expanded && (
          <TodoDetails
            todo={todo}
            id={detailsId}
            dirtyRef={editDirty}
            leaving={leave?.from === todo.id}
            onDiscard={discardLeave}
            onKeepEditing={() => setLeave(null)}
            onSave={(changes) => saveDetails(todo, changes)}
            onDelete={() => deleteDetails(todo)}
            confirmingDelete={rowDeleteId === todo.id}
            onCancelDelete={() => {
              setRowDeleteId(null);
              deleteRefs.current.get(todo.id)?.focus();
            }}
            ref={(element) => {
              if (element) panelRefs.current.set(todo.id, element);
              else panelRefs.current.delete(todo.id);
            }}
          />
        )}
      </li>
    );
  }

  function weekTasks(day: string) {
    const tasks = filteredTodos.filter((todo) => todo.plannedDate === day);
    if (day === today && currentWeek) {
      for (const todo of filteredTodos) {
        if (overdueIds.has(todo.id) && !tasks.some((task) => task.id === todo.id)) tasks.push(todo);
      }
    }
    return tasks.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt));
  }

  return (
    <Card aria-label="Suas tarefas">
      <div className="agenda-bar">
        <div className="view-switch" role="group" aria-label="Visão da agenda">
          {(['Dia', 'Semana', 'Mês'] as const satisfies readonly AgendaView[]).map((option) => (
            <Button key={option} type="button" variant="filter" data-view={option} aria-pressed={view === option} onClick={() => { setSearchText(''); setView(option); }}>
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
                <Select value={date.slice(5, 7)} disabled={!date} onChange={(event) => openMonth(`${date.slice(0, 4)}-${event.target.value}`)}>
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
          {showFilters && (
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
                    onClick={() => changeFilter(option)}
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
                <select value={priorityFilter} onChange={(event) => changeFilter(filter, event.target.value as TodoPriority | 'Todas')}>
                  <option value="Todas">Importância: todas</option>
                  <option value="alta">Alta</option>
                  <option value="media">Média</option>
                  <option value="baixa">Baixa</option>
                </select>
              </label>
            </MenuButton>
          )}
          <div className="search-field">
            <label htmlFor={searchId} className="sr-only">Buscar tarefas</label>
            <input
              id={searchId}
              ref={searchRef}
              type="text"
              className="search-input"
              autoComplete="off"
              maxLength={MAX_SEARCH_LENGTH}
              placeholder="Buscar tarefas"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value.slice(0, MAX_SEARCH_LENGTH))}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  search.search();
                } else if (event.key === 'Escape' && searchText) {
                  event.preventDefault();
                  setSearchText('');
                }
              }}
            />
            {searchText && (
              <button type="button" className="search-clear" aria-label="Limpar busca" onClick={clearSearch}>
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {searching && (
        <section className="search-results-area" aria-label="Busca">
          {search.status === 'pending' && <p role="status" className="search-status">Buscando…</p>}
          {search.status === 'error' && <p role="alert" className="todo-error">{SEARCH_ERROR}</p>}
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
                    <button type="button" className="search-result" onClick={() => openSearchResult(item)}>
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
      )}

      {!searching && <>

      <nav className="day-navigation" data-view={view} aria-label={isMonth ? 'Navegação do mês' : view === 'Semana' ? 'Navegação da semana' : 'Navegação do dia'}>
        {isMonth ? (
          <>
            <button type="button" disabled={!date} onClick={() => setDate(shiftMonth(date, -1))}>Mês anterior</button>
            <time dateTime={range?.start.slice(0, 7)} aria-live="polite" className="month-title">{monthLabel || 'Carregando data…'}</time>
            <button type="button" disabled={!date} onClick={() => setDate(shiftMonth(date, 1))}>Próximo mês</button>
            <button type="button" onClick={() => setDate(localDate())}>Este mês</button>
          </>
        ) : view === 'Semana' ? (
          <>
            <button type="button" className="icon-button" aria-label="Semana anterior" disabled={!date} onClick={() => moveDay(-7)}><span aria-hidden="true">«</span></button>
            <time dateTime={range?.start} aria-live="polite">
              {range ? `Semana de ${range.start.split('-').reverse().join('/')} a ${range.end.split('-').reverse().join('/')}` : 'Carregando data…'}
            </time>
            <button type="button" className="icon-button" aria-label="Próxima semana" disabled={!date} onClick={() => moveDay(7)}><span aria-hidden="true">»</span></button>
            <button type="button" onClick={() => setDate(localDate())}>Esta semana</button>
          </>
        ) : (
          <>
            <time className="sr-only" dateTime={date} aria-live="polite">{date ? date.split('-').reverse().join('/') : 'Carregando data…'}</time>
            <div className="day-strip-row">
              <button type="button" className="icon-button" aria-label="Semana anterior" disabled={!date} onClick={() => moveDay(-7)}><span aria-hidden="true">«</span></button>
              {date && (
                <DayStrip
                  date={date}
                  today={today}
                  weekTodos={weekTodos}
                  dropOverDay={dropOverDay}
                  canDropOnDay={isDropTargetDay}
                  onSelect={openDay}
                />
              )}
              <button type="button" className="icon-button" aria-label="Próxima semana" disabled={!date} onClick={() => moveDay(7)}><span aria-hidden="true">»</span></button>
              <button type="button" className="today-button" onClick={() => setDate(localDate())}>Hoje</button>
            </div>
          </>
        )}
      </nav>

      {!isMonth && <form className="todo-form" onSubmit={(event) => void submitTodo(event)} aria-busy={submitting} noValidate>
        <div className="todo-form-row">
          <label htmlFor={inputId} className="sr-only">Nova tarefa</label>
          <Input
            id={inputId}
            type="text"
            autoComplete="off"
            {...register('title')}
            aria-invalid={formError ? true : undefined}
            aria-describedby={formError ? errorId : undefined}
            placeholder={newTodoPlaceholder(date)}
          />
          <Button type="submit" disabled={submitting}>
            <span aria-hidden="true">+</span> Adicionar
          </Button>
        </div>
        <div className="todo-form-meta">
          <label htmlFor={dateId} className="sr-only">Data planejada</label>
          <input id={dateId} type="date" {...register('plannedDate', { onChange: (event) => openPlannedDate(event.target.value) })} aria-invalid={errors.plannedDate ? true : undefined}
            aria-describedby={errors.plannedDate ? dateErrorId : undefined} />
          <label htmlFor={priorityId} className="sr-only">Importância</label>
          <select id={priorityId} {...register('priority')}>
            <option value="alta">Alta</option>
            <option value="media">Média</option>
            <option value="baixa">Baixa</option>
          </select>
        </div>
        {formError && <p id={errorId} role="alert" className="todo-error">{formError}</p>}
        {errors.plannedDate && <p id={dateErrorId} role="alert" className="todo-error">{errors.plannedDate.message}</p>}
      </form>}

      {!isMonth && <div className="list-heading">
        <h3>Minha lista</h3>
        {!blockPartialList && todos.length > 0 && <span className="task-count">{formatCount(todos.length)} {todos.length === 1 ? 'tarefa' : 'tarefas'}</span>}
      </div>}

      {notice && notice.kind !== 'error' && (
        <p
          role="status"
          className="todo-notice"
          onMouseEnter={() => setNoticeHover(true)}
          onMouseLeave={() => setNoticeHover(false)}
          onFocus={() => setNoticeFocus(true)}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setNoticeFocus(false); }}
        >
          {notice.kind === 'deleted' ? 'Tarefa excluída.' : 'Tarefa restaurada.'}
          {notice.kind === 'deleted' && (
            <button
              type="button"
              ref={undoRef}
              className="todo-notice-action"
              disabled={updatingIds.has(notice.id)}
              onClick={() => void undoDelete(notice)}
            >
              Desfazer
            </button>
          )}
          {notice.kind === 'deleted' && restoreError && <span role="alert" className="todo-notice-error">{restoreError}</span>}
        </p>
      )}
      {notice?.kind === 'error' && <p role="alert" className="todo-error">{notice.text}</p>}

      {status === 'loading' && (
        <div className="loading-area">
          <p role="status" aria-label="Carregando tarefas" className="loading-label">Carregando tarefas…</p>
          <LoadingSkeleton />
        </div>
      )}
      {status === 'error' && <p role="alert" className="todo-error load-error">{LOAD_ERROR}</p>}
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
              {displayedTodos.map((todo) => renderTodoItem(todo, overdueIds.has(todo.id) && today === date,
                exitingIds.has(todo.id) && !matchesFilter(todo, filter, priorityFilter)))}
            </ul>
          )}
        </>
      )}
      {isMonth && status === 'ready' && (
        <>
          {todos.length === 0 && <p className="week-empty-note">Nenhuma tarefa neste mês.</p>}
          <div className="month-grid" role="group" aria-label={`Calendário de ${monthLabel}`}>
            {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((name) => (
              <span key={name} className="month-weekday" aria-hidden="true">{name}</span>
            ))}
            {monthCells.map((cell, index) => cell ? (
              <button
                key={cell.day}
                type="button"
                className="month-day"
                data-high={cell.high || undefined}
                data-today={cell.day === today || undefined}
                aria-label={`${cell.day.split('-').reverse().join('/')}: ${cell.total} ${cell.total === 1 ? 'tarefa' : 'tarefas'}, ${cell.done} ${cell.done === 1 ? 'concluída' : 'concluídas'}${cell.high ? ', com tarefa de alta importância pendente' : ''}`}
                onClick={() => openDay(cell.day)}
              >
                <span className="month-day-number" aria-hidden="true">{Number(cell.day.slice(8))}</span>
                {cell.total > 0 && <span className="month-day-count" aria-hidden="true">{formatCount(cell.done)}/{formatCount(cell.total)}</span>}
                {cell.high && <span className="month-day-high" aria-hidden="true">▲ alta</span>}
              </button>
            ) : <span key={`vazio-${index}`} className="month-blank" aria-hidden="true" />)}
          </div>
          <p className="month-legend">Em cada dia: concluídas/total. ▲ alta marca tarefa de alta importância pendente. Os filtros não alteram o calendário.</p>
        </>
      )}
      {view === 'Semana' && !blockPartialList && status === 'ready' && (
        <div className="week-grid" aria-label="Dias da semana">
          {weekDays.map((day) => {
            const tasks = weekTasks(day);
            const weekday = new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long' });
            return (
              <section
                key={day}
                className="week-day"
                aria-label={`${weekday}, ${day.split('-').reverse().join('/')}`}
                data-drop-day={day}
                data-drop-target={isDropTargetDay(day) || undefined}
                data-drop-over={dropOverDay === day || undefined}
              >
                <h4>
                  <span>{weekday}</span>
                  <time dateTime={day}>{day.split('-').reverse().join('/')}</time>
                </h4>
                {tasks.length > 0 ? (
                  <ul className="todo-list week-day-list" aria-label={`Tarefas de ${weekday}`}>
                    {tasks.map((todo) => renderTodoItem(todo, day === today && overdueIds.has(todo.id)))}
                  </ul>
                ) : <p className="week-day-empty">Sem tarefas</p>}
              </section>
            );
          })}
        </div>
      )}
      {view === 'Semana' && status === 'ready' && todos.length === 0 && (
        <p className="week-empty-note">Nenhuma tarefa ainda nesta semana.</p>
      )}
      {updateError && <p role="alert" className="todo-error update-error">{updateError}</p>}
      </>}
      {dragChip && (
        <div
          ref={chipRef}
          className="todo-drag-chip"
          data-phase={dragChip.phase}
          data-has-target={Boolean(dragChip.targetDay) || undefined}
          style={{ transform: `translate3d(${dragChip.x}px, ${dragChip.y}px, 0)` }}
          aria-hidden="true"
        >
          <div ref={chipBodyRef} className="todo-drag-chip-body">
            <div className="todo-drag-chip-title-row">
              {dragChip.todo.priority === 'alta' && <span className="todo-drag-chip-high">▲</span>}
              <span className="todo-drag-chip-title">{dragChip.todo.title}</span>
            </div>
            <span className="todo-drag-chip-target">
              {dragChip.targetDay ? formatDropTargetLabel(dragChip.targetDay) : 'Arraste até outro dia'}
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
