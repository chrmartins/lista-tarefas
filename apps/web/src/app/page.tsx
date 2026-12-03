import { ApiStatus } from '../features/health/api-status';
import { TodosPanel } from '../features/todos/todos-panel';

export default function HomePage() {
  return (
    <main className="page-shell">
      <header className="hero">
        <h1>Lista de tarefas</h1>
        <ApiStatus />
      </header>
      <TodosPanel includeOverdue />
    </main>
  );
}
