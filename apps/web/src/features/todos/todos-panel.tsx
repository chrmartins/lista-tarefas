'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type AnimationEvent, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { createTodoSchema, INVALID_TITLE_MESSAGE, type CreateTodoInput, type Todo } from '@lista-tarefas/contracts';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { LOAD_ERROR, useTodos } from './use-todos';
import { FILTERS, useTodoFilter, type TodoFilter } from './filter-store';

function matchesFilter(todo: Todo, filter: TodoFilter) {
  return filter === 'Todas' || (filter === 'Concluídas' ? todo.done : !todo.done);
}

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

export function TodosPanel() {
  const { todos, status, submitting, error, addTodo, updateTodo, updatingIds, updateError } = useTodos();
  const { register, getValues, setError, clearErrors, reset, formState: { errors } } = useForm<CreateTodoInput>({
    defaultValues: { title: '' },
  });
  const formError = errors.title?.message ?? error;
  const { filter, setFilter } = useTodoFilter();
  const filterRef = useRef<TodoFilter>(filter);
  const todosRef = useRef(todos);
  const [createdIds, setCreatedIds] = useState<Set<number>>(() => new Set());
  const [exitingIds, setExitingIds] = useState<Set<number>>(() => new Set());
  const itemRefs = useRef(new Map<number, HTMLLIElement>());
  const previousRects = useRef(new Map<number, DOMRect>());
  const movements = useRef(new Set<Animation>());
  const inputId = useId();
  const errorId = useId();
  const filteredTodos = todos.filter((todo) => matchesFilter(todo, filter));
  const displayedTodos = todos.filter((todo) => matchesFilter(todo, filter) || exitingIds.has(todo.id));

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

  useLayoutEffect(() => {
    filterRef.current = filter;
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
    if (!createTodoSchema.safeParse(values).success) {
      setError('title', { type: 'validate', message: INVALID_TITLE_MESSAGE });
      return;
    }
    clearErrors('title');
    const { title } = values;
    const created = await addTodo(title, (confirmed) => {
      if (!todosRef.current.some((todo) => todo.id === confirmed.id) &&
          !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        setCreatedIds((current) => new Set(current).add(confirmed.id));
      }
    });
    if (created) {
      reset();
    }
  }

  function changeFilter(nextFilter: TodoFilter) {
    if (nextFilter === filter) return;
    rememberPositions();
    filterRef.current = nextFilter;
    const leaving = todos.filter(
      (todo) => matchesFilter(todo, filter) && !matchesFilter(todo, nextFilter),
    );
    setExitingIds((current) => {
      const next = new Set([...current].filter((id) =>
        !todos.some((todo) => todo.id === id && matchesFilter(todo, nextFilter)),
      ));
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        for (const todo of leaving) next.add(todo.id);
      }
      return next;
    });
    setFilter(nextFilter);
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
    const updated = await updateTodo(todo.id, done, (confirmed) => {
      rememberPositions();
      if (matchesFilter(todo, filterRef.current) && !matchesFilter(confirmed, filterRef.current) &&
          !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        setExitingIds((current) => new Set(current).add(todo.id));
      }
    });
    if (!updated) previousRects.current.clear();
  }

  return (
    <Card aria-label="Suas tarefas">
      <div className="section-heading">
        <div>
          <p className="eyebrow">UM PASSO DE CADA VEZ</p>
          <h2>O que vamos fazer?</h2>
        </div>
        <span className="heading-spark" aria-hidden="true">✳</span>
      </div>

      <form className="todo-form" onSubmit={(event) => void submitTodo(event)} aria-busy={submitting}>
        <label htmlFor={inputId}>Nova tarefa</label>
        <div className="todo-form-row">
          <Input
            id={inputId}
            type="text"
            autoComplete="off"
            {...register('title')}
            aria-invalid={formError ? true : undefined}
            aria-describedby={formError ? errorId : undefined}
            placeholder="Ex.: caminhar por 20 minutos"
          />
          <Button type="submit" disabled={submitting}>
            <span aria-hidden="true">+</span> Adicionar
          </Button>
        </div>
        {formError && <p id={errorId} role="alert" className="todo-error">{formError}</p>}
      </form>

      <div className="list-heading">
        <h3>Minha lista</h3>
        {todos.length > 0 && <span className="task-count">{todos.length} {todos.length === 1 ? 'tarefa' : 'tarefas'}</span>}
      </div>

      {status === 'loading' && (
        <div className="loading-area">
          <p role="status" aria-label="Carregando tarefas" className="loading-label">Carregando tarefas…</p>
          <LoadingSkeleton />
        </div>
      )}
      {status === 'error' && <p role="alert" className="todo-error load-error">{LOAD_ERROR}</p>}
      {status === 'ready' && todos.length === 0 && (
        <div className="empty-state">
          <EmptyIllustration />
          <p>Nenhuma tarefa ainda</p>
          <span>Adicione uma tarefa para começar.</span>
        </div>
      )}

      {todos.length > 0 && (
        <>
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
          {filteredTodos.length === 0 && (
            <div className="empty-state filtered-empty">
              <EmptyIllustration filtered />
              <p>Nenhuma tarefa corresponde ao filtro</p>
              <span>Experimente outra opção acima.</span>
            </div>
          )}
          {displayedTodos.length > 0 && (
            <ul aria-label="Tarefas" className="todo-list" aria-hidden={filteredTodos.length === 0 || undefined}>
              {displayedTodos.map((todo) => {
                const exiting = exitingIds.has(todo.id) && !matchesFilter(todo, filter);
                return (
                  <li
                    key={todo.id}
                    ref={(element) => {
                      if (element) itemRefs.current.set(todo.id, element);
                      else itemRefs.current.delete(todo.id);
                    }}
                    className={`todo-item${todo.done ? ' is-done' : ''}${createdIds.has(todo.id) ? ' is-entering' : ''}${exiting ? ' is-exiting' : ''}`}
                    data-exiting={exiting || undefined}
                    aria-hidden={exiting || undefined}
                    onAnimationEnd={(event) => {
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
                      aria-label={todo.title}
                      checked={todo.done}
                      disabled={updatingIds.has(todo.id) || exiting}
                      onChange={(event) => void handleToggle(todo, event.target.checked)}
                    />
                    {todo.title}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {updateError && <p role="alert" className="todo-error update-error">{updateError}</p>}
    </Card>
  );
}
