import { ApiStatus } from '@/domains/health';
import { TodosPanel } from '@/domains/todos';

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
