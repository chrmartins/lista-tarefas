'use client';

import { useId, useState, type FormEvent } from 'react';
import { LOAD_ERROR, useTodos } from './use-todos';

export function TodosPanel() {
  const { todos, status, submitting, error, addTodo, updateTodo, updatingIds, updateError } = useTodos();
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState<'Todas' | 'Pendentes' | 'Concluídas'>('Todas');
  const filteredTodos = todos.filter((todo) =>
    filter === 'Todas' || (filter === 'Concluídas' ? todo.done : !todo.done),
  );
  const inputId = useId();
  const errorId = useId();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (await addTodo(title)) setTitle('');
  }

  return (
    <section className="todos">
      <form className="todo-form" onSubmit={(event) => void handleSubmit(event)} aria-busy={submitting}>
        <label htmlFor={inputId}>Nova tarefa</label>
        <div className="todo-form-row">
          <input
            id={inputId}
            type="text"
            autoComplete="off"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <button type="submit" disabled={submitting}>
            Adicionar
          </button>
        </div>
        {error && (
          <p id={errorId} role="alert" className="todo-error">
            {error}
          </p>
        )}
      </form>

      {status === 'loading' && <p>Carregando tarefas…</p>}
      {status === 'error' && (
        <p role="alert" className="todo-error">
          {LOAD_ERROR}
        </p>
      )}
      {status === 'ready' && todos.length === 0 && <p>Nenhuma tarefa ainda</p>}
      {todos.length > 0 && (
        <>
          <div role="group" aria-label="Filtrar tarefas">
            {(['Todas', 'Pendentes', 'Concluídas'] as const).map((option) => (
              <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>
                {option}
              </button>
            ))}
          </div>
          {filteredTodos.length === 0 ? (
            <p>Nenhuma tarefa corresponde ao filtro</p>
          ) : (
            <ul aria-label="Tarefas" className="todo-list">
              {filteredTodos.map((todo) => (
                <li key={todo.id}>
                  <input
                    type="checkbox"
                    aria-label={todo.title}
                    checked={todo.done}
                    disabled={updatingIds.has(todo.id)}
                    onChange={(event) => void updateTodo(todo.id, event.target.checked)}
                  />
                  {todo.title}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {updateError && <p role="alert" className="todo-error">{updateError}</p>}
    </section>
  );
}
