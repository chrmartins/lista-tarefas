import { ApiStatus } from '../features/health/api-status';
import { TodosPanel } from '../features/todos/todos-panel';

export default function HomePage() {
  return (
    <main>
      <h1>Lista de tarefas</h1>
      <ApiStatus />
      <TodosPanel />
    </main>
  );
}
