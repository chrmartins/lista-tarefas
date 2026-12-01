'use client';

import { useId, useState, type FormEvent } from 'react';
import { LOAD_ERROR, useTodos } from './use-todos';

export function TodosPanel() {
  const { todos, status, submitting, error, addTodo } = useTodos();
  const [title, setTitle] = useState('');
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
        <ul aria-label="Tarefas" className="todo-list">
          {todos.map((todo) => (
            <li key={todo.id}>{todo.title}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
