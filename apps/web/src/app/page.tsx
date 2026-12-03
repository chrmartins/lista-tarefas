import { ApiStatus } from '../features/health/api-status';
import { TodosPanel } from '../features/todos/todos-panel';

export default function HomePage() {
  return (
    <main className="page-shell">
      <header className="hero">
        <div>
          <span className="brand-mark" aria-hidden="true">✳</span>
          <p className="hero-kicker">ROTINA COM MAIS LEVEZA</p>
          <h1>Lista de tarefas</h1>
        </div>
        <ApiStatus />
      </header>
      <TodosPanel includeOverdue />
    </main>
  );
}
