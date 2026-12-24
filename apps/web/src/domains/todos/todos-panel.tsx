'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { Todo, UpdateTodoInput } from '@lista-tarefas/contracts';
import { Card } from '@/components/ui/card';
import type { SaveResult } from './tarefa/todo-details';
import { AgendaBar } from './agenda/agenda-bar';
import { DayNavigation } from './agenda/day-navigation';
import { AgendaContent } from './agenda/agenda-content';
import { NewTodoForm } from './criar/new-todo-form';
import { SearchResults } from './busca/search-results';
import { TodoDragChip } from './arrastar/todo-drag-chip';
import { LimparConcluidas } from './tarefa/limpar-concluidas';
import { TodoItem, type TodoItemContext } from './tarefa/todo-item';
import { TodoNotice } from './aviso/todo-notice';
import { byImportance, formatCount, matchesFilter, monthTitle } from './lib/todo-utils';
import { DELETE_ERROR, UPDATE_ERROR, useTodos, useWeekTodos } from './dados/use-todos';
import { useDetailsState } from './tarefa/use-details-state';
import { useNewTodoForm } from './criar/use-new-todo-form';
import { useNotice } from './aviso/use-notice';
import { useTodoMotion } from './tarefa/use-todo-motion';
import { useTodoSearch } from './busca/use-todo-search';
import { useTodoDrag } from './arrastar/use-todo-drag';
import { useTodoFilter, type TodoFilter } from './estado/filter-store';
import { monthRange, shiftDate, weekRange } from '@/lib/dates';

export function TodosPanel({ includeOverdue = false }: { includeOverdue?: boolean } = {}) {
  const { date, today, view, setDate, setView, filter, setFilter, priorityFilter, setPriorityFilter } = useTodoFilter();
  const isMonth = view === 'Mês';
  const range = date ? (view === 'Semana' ? weekRange(date) : isMonth ? monthRange(date) : undefined) : undefined;
  const { todos, overdueIds, status, submitting, error, addTodo, updateTodo, removeTodo, restoreTodo, clearCompleted, updatingIds, updateError } = useTodos({ includeOverdue: includeOverdue && !isMonth, range });
  const weekTodos = useWeekTodos(view === 'Dia');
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
  const inputId = useId();
  const detailsBaseId = useId();
  const { createdIds, setCreatedIds, exitingIds, setExitingIds, itemRefs, previousRects, rememberPositions, finishExit, finishEnter } = useTodoMotion();
  const { openId, setOpenId, rowDeleteId, setRowDeleteId, leave, setLeave, editDirty, pendingFocus, checkboxRefs, panelRefs, buttonRefs, deleteRefs, toggleDetails, discardLeave, closeDetails } = useDetailsState(todos, inputId);
  const { notice, setNotice, restoreError, setRestoreError, setHover, setFocus } = useNotice();
  const undoRef = useRef<HTMLButtonElement>(null);
  const form = useNewTodoForm({ date, setDate, error, submitting, addTodo, dateRef, todosRef, setCreatedIds });
  const { draggingId, dropOverDay, dragChip, chipRef, chipBodyRef, handleItemPointerDown } = useTodoDrag({
    updatingIds,
    isDirtyEditing: (id) => openId === id && editDirty.current,
    onDropTodo: (todo, targetDay) => { void rescheduleTodo(todo, targetDay); },
  });
  const filteredTodos = todos.filter((todo) => matchesFilter(todo, filter, priorityFilter));
  const displayedTodos = todos.filter((todo) => matchesFilter(todo, filter, priorityFilter) || exitingIds.has(todo.id)).sort(byImportance);
  const draggingTodo = draggingId !== null ? todos.find((todo) => todo.id === draggingId) ?? null : null;
  const isDropTargetDay = (day: string) => Boolean(draggingTodo && !updatingIds.has(draggingTodo.id) && draggingTodo.plannedDate !== day);
  const weekDays = range ? Array.from({ length: 7 }, (_, index) => shiftDate(range.start, index)) : [];
  const monthLabel = range && isMonth ? monthTitle(range) : '';

  useLayoutEffect(() => {
    filterRef.current = filter;
    priorityFilterRef.current = priorityFilter;
    dateRef.current = date;
    todosRef.current = todos;
  });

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
    closeDetails();
    pendingFocus.current = null;
    setRestoreError(null);
    setNotice({ kind: 'deleted', id: todo.id, title: todo.title });
    document.getElementById(inputId)?.focus();
    return { ok: true };
  }

  function openDay(day: string) {
    setView('Dia');
    setDate(day);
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
      closeDetails();
    }
  }

  const itemContext: TodoItemContext = {
    view, detailsBaseId, openId, rowDeleteId, updatingIds, createdIds, leavingId: leave?.from ?? null, editDirty,
    itemRefs, checkboxRefs, buttonRefs, deleteRefs, panelRefs,
    onPointerDown: handleItemPointerDown,
    onToggleDetails: toggleDetails,
    onShowInDay: showDetailsInDay,
    onToggle: (todo, done) => void handleToggle(todo, done),
    onChangePriority: (todo, priority) => {
      rememberPositions();
      void updateTodo(todo.id, { priority });
    },
    onRowDelete: setRowDeleteId,
    onCancelRowDelete: (id) => {
      setRowDeleteId(null);
      deleteRefs.current.get(id)?.focus();
    },
    onDelete: deleteDetails,
    onSave: saveDetails,
    onDiscard: discardLeave,
    onKeepEditing: () => setLeave(null),
    onExitEnd: finishExit,
    onEnterEnd: finishEnter,
  };

  function renderTodoItem(todo: Todo, isOverdue: boolean, exiting = false) {
    const canDrag = (view === 'Dia' || view === 'Semana') && !exiting && !updatingIds.has(todo.id) && rowDeleteId !== todo.id;
    return <TodoItem key={todo.id} todo={todo} ctx={itemContext} isOverdue={isOverdue} exiting={exiting} canDrag={canDrag} isDragging={draggingId === todo.id} />;
  }

  return (
    <Card role="region" className="todos-card" aria-label="Suas tarefas">
      <h2 className="app-page-title">Tarefas</h2>
      <AgendaBar
        view={view}
        onSelectView={(option) => { setSearchText(''); setView(option); }}
        date={date}
        onOpenMonth={openMonth}
        showFilters={showFilters}
        filter={filter}
        priorityFilter={priorityFilter}
        activeFilters={activeFilters}
        onChangeFilter={changeFilter}
        searchText={searchText}
        onSearchText={setSearchText}
        searchRef={searchRef}
        onSearch={search.search}
        onClearSearch={() => { setSearchText(''); searchRef.current?.focus(); }}
      />

      {searching && <SearchResults search={search} searchTerm={searchTerm} activeFilters={activeFilters} onOpen={openSearchResult} />}

      {!searching && <>

      <DayNavigation
        view={view}
        date={date}
        today={today}
        range={range}
        monthLabel={monthLabel}
        weekTodos={weekTodos}
        dropOverDay={dropOverDay}
        canDropOnDay={isDropTargetDay}
        onSetDate={setDate}
        onMoveDay={(offset) => setDate(shiftDate(date, offset))}
        onSelectDay={openDay}
      />

      {!isMonth && <NewTodoForm form={form} inputId={inputId} date={date} view={view} submitting={submitting} />}

      {!isMonth && <div className="list-heading">
        <h3>Minha lista</h3>
        {!blockPartialList && todos.length > 0 && <span className="task-count">{formatCount(todos.length)} {todos.length === 1 ? 'tarefa' : 'tarefas'}</span>}
        <LimparConcluidas todos={status === 'ready' && !blockPartialList ? filteredTodos.filter((todo) => todo.done) : []} clear={clearCompleted}
          onCleared={(count) => { if (count > 0) setNotice({ kind: 'cleared', count }); document.getElementById(inputId)?.focus(); }} />
      </div>}

      <TodoNotice
        notice={notice}
        restoreError={restoreError}
        updatingIds={updatingIds}
        undoRef={undoRef}
        onHover={setHover}
        onFocus={setFocus}
        onUndo={(deleted) => void undoDelete(deleted)}
      />

      <AgendaContent
        view={view} status={status} todos={todos} filteredTodos={filteredTodos} displayedTodos={displayedTodos}
        overdueIds={overdueIds} exitingIds={exitingIds} today={today} date={date} range={range} monthLabel={monthLabel}
        blockPartialList={blockPartialList} filter={filter} priorityFilter={priorityFilter} weekDays={weekDays}
        currentWeek={currentWeek} dropOverDay={dropOverDay} isDropTargetDay={isDropTargetDay} updateError={updateError}
        renderItem={renderTodoItem} onOpenDay={openDay}
      />
      </>}
      {dragChip && <TodoDragChip dragChip={dragChip} chipRef={chipRef} chipBodyRef={chipBodyRef} />}
    </Card>
  );
}
