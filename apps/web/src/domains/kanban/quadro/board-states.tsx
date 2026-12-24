import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { KanbanHeader } from './kanban-header';

/** O quadro carregando: o cabeçalho e três blocos com a forma de raia. */
export function BoardLoading({ name }: { name?: string }) {
  return (
    <>
      <KanbanHeader name={name} />
      <div className="loading-area">
        <p role="status" aria-label="Carregando o quadro" className="loading-label">Carregando o quadro…</p>
        <div className="kanban-board" aria-hidden="true">
          {[0, 1, 2].map((i) => <div key={i} data-slot="lane-skeleton" className="kanban-lane kanban-lane-skeleton" />)}
        </div>
      </div>
    </>
  );
}

/** A carga falhou: o cabeçalho, o aviso e "Tentar de novo". */
export function BoardError({ message, onRetry, name }: { message: string; onRetry: () => void; name?: string }) {
  return (
    <>
      <KanbanHeader name={name} />
      <Alert role="alert" className="load-error kanban-error">
        <p>{message}</p>
        <Button variant="outline" onClick={onRetry}>Tentar de novo</Button>
      </Alert>
    </>
  );
}
