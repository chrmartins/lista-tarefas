import { ApiStatus } from '../features/health/api-status';

export default function HomePage() {
  return (
    <main>
      <h1>Lista de tarefas</h1>
      <ApiStatus />
    </main>
  );
}
