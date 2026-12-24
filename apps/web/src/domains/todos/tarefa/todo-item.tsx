import type { AnimationEvent, MutableRefObject, PointerEvent as ReactPointerEvent } from 'react';
import type { Todo, TodoPriority, UpdateTodoInput } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { SelectField } from '@/components/select-field';
import { PRIORITY_OPTIONS } from '../lib/priority-options';
import { TOQUE, useMedia } from '@/lib/use-media';
import { useModoLeitura } from '@/domains/conta';
import { DeleteConfirm } from './delete-confirm';
import { TodoDetails, type SaveResult } from './todo-details';
import { formatOverdueDate } from '@/lib/dates';
import type { AgendaView } from '../estado/filter-store';

/** Estado e callbacks que o painel compartilha com todas as linhas (as mesmas em cada tarefa). */
export type TodoItemContext = {
  view: AgendaView;
  detailsBaseId: string;
  openId: number | null;
  rowDeleteId: number | null;
  /** A linha da tarefa tem um PATCH em voo: seus controles ficam desabilitados. */
  updatingIds: Set<number>;
  createdIds: Set<number>;
  /** Id da tarefa cujo painel pediu para sair com a edição suja. */
  leavingId: number | null;
  editDirty: MutableRefObject<boolean>;
  itemRefs: MutableRefObject<Map<number, HTMLLIElement>>;
  checkboxRefs: MutableRefObject<Map<number, HTMLInputElement>>;
  buttonRefs: MutableRefObject<Map<number, HTMLButtonElement>>;
  deleteRefs: MutableRefObject<Map<number, HTMLButtonElement>>;
  panelRefs: MutableRefObject<Map<number, HTMLElement>>;
  onPointerDown: (event: ReactPointerEvent<HTMLLIElement>, todo: Todo, canDrag: boolean) => void;
  onToggleDetails: (id: number) => void;
  onShowInDay: (todo: Todo) => void;
  onToggle: (todo: Todo, done: boolean) => void;
  onChangePriority: (todo: Todo, priority: TodoPriority) => void;
  onRowDelete: (id: number) => void;
  onCancelRowDelete: (id: number) => void;
  onDelete: (todo: Todo) => Promise<SaveResult>;
  onSave: (todo: Todo, changes: UpdateTodoInput) => Promise<SaveResult>;
  onDiscard: () => void;
  onKeepEditing: () => void;
  onExitEnd: (event: AnimationEvent<HTMLLIElement>, id: number) => void;
  onEnterEnd: (id: number) => void;
};

/** Registra o elemento no mapa por id enquanto ele está montado. */
const track = <T,>(map: MutableRefObject<Map<number, T>>, id: number) => (element: T | null) => {
  if (element) map.current.set(id, element);
  else map.current.delete(id);
};

/** Linha da tarefa: marcar, abrir detalhes, excluir, importância; também é o ponto de partida do arrasto. */
export function TodoItem({ todo, ctx, isOverdue, exiting = false, canDrag, isDragging }: {
  todo: Todo;
  ctx: TodoItemContext;
  isOverdue: boolean;
  exiting?: boolean;
  canDrag: boolean;
  isDragging: boolean;
}) {
  const { view, updatingIds, rowDeleteId } = ctx;
  // Em modo leitura a linha só mostra: nada marca, exclui, muda a importância nem arrasta.
  const leitura = useModoLeitura();
  canDrag = canDrag && !leitura;
  // No toque a linha tem só Detalhes (excluir e mudar a importância ficam dentro dele) e, se for o caso, "▲ Alta".
  const toque = useMedia(TOQUE);
  const detailsId = `${ctx.detailsBaseId}-${todo.id}`;
  const expanded = view === 'Dia' && ctx.openId === todo.id;
  return (
    <li
      ref={track(ctx.itemRefs, todo.id)}
      className={`todo-item${todo.done ? ' is-done' : ''}${ctx.createdIds.has(todo.id) ? ' is-entering' : ''}${exiting ? ' is-exiting' : ''}`}
      data-draggable={canDrag || undefined}
      data-dragging={isDragging || undefined}
      data-exiting={exiting || undefined}
      aria-hidden={exiting || undefined}
      onPointerDown={(event) => ctx.onPointerDown(event, todo, canDrag)}
      onClick={(event) => {
        if (view === 'Dia' && !exiting && event.target === event.currentTarget) ctx.onToggleDetails(todo.id);
      }}
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget) return;
        if (exiting) ctx.onExitEnd(event, todo.id);
        if (event.animationName === 'todo-enter') ctx.onEnterEnd(todo.id);
      }}
    >
      <Checkbox
        nativeButton
        render={<button type="button" />}
        ref={track(ctx.checkboxRefs, todo.id)}
        aria-label={todo.title}
        checked={todo.done}
        disabled={updatingIds.has(todo.id) || exiting || leitura}
        onCheckedChange={(checked) => ctx.onToggle(todo, checked)}
      />
      {todo.title}
      <div className="todo-actions">
        {toque && todo.priority === 'alta' && <span className="todo-priority-text">▲ Alta</span>}
        <Button
          variant="ghost"
          size="icon"
          ref={track(ctx.buttonRefs, todo.id)}
          className="todo-details-button"
          aria-label={`Detalhes de ${todo.title}${todo.description ? ' (com descrição)' : ''}`}
          aria-expanded={expanded}
          aria-controls={expanded ? detailsId : undefined}
          data-has-description={todo.description ? true : undefined}
          disabled={exiting}
          onClick={() => (view === 'Dia' ? ctx.onToggleDetails(todo.id) : ctx.onShowInDay(todo))}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path className="sheet" d="M5 2.5h7l3.5 3.5v11a1 1 0 0 1-1 1h-9.5a1 1 0 0 1-1-1v-13.5a1 1 0 0 1 1-1Z" />
            {todo.description && <path className="lines" d="M7 9.5h6M7 12.5h6M7 15h3.5" />}
          </svg>
          <svg className="chevron" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
            <path d={expanded ? 'm2 6.5 3-3 3 3' : 'm2 3.5 3 3 3-3'} />
          </svg>
        </Button>
        {view === 'Dia' && !leitura && !toque && (
          <Button
            variant="destructive"
            size="icon"
            ref={track(ctx.deleteRefs, todo.id)}
            className="todo-row-delete"
            aria-label={`Excluir ${todo.title}`}
            disabled={updatingIds.has(todo.id) || exiting}
            onClick={() => ctx.onRowDelete(todo.id)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M4 6h12M8 6V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V6M5.5 6l.7 10a1.5 1.5 0 0 0 1.5 1.4h4.6a1.5 1.5 0 0 0 1.5-1.4l.7-10M8.5 9v5.5M11.5 9v5.5" />
            </svg>
          </Button>
        )}
        {!toque && (
          <SelectField
            className="w-auto min-h-0"
            aria-label={`Importância de ${todo.title}`}
            data-priority={todo.priority}
            value={todo.priority}
            disabled={updatingIds.has(todo.id) || exiting || leitura}
            options={PRIORITY_OPTIONS}
            onValueChange={(priority) => ctx.onChangePriority(todo, priority as TodoPriority)}
          />
        )}
      </div>
      {isOverdue && (
        <span className="todo-overdue-label">Atrasada desde {formatOverdueDate(todo.plannedDate)}</span>
      )}
      {view === 'Dia' && rowDeleteId === todo.id && !expanded && !exiting && (
        <DeleteConfirm
          onConfirm={() => ctx.onDelete(todo)}
          onCancel={() => ctx.onCancelRowDelete(todo.id)}
        />
      )}
      {expanded && (
        <TodoDetails
          todo={todo}
          id={detailsId}
          dirtyRef={ctx.editDirty}
          leaving={ctx.leavingId === todo.id}
          onDiscard={ctx.onDiscard}
          onKeepEditing={ctx.onKeepEditing}
          onSave={(changes) => ctx.onSave(todo, changes)}
          onDelete={() => ctx.onDelete(todo)}
          confirmingDelete={rowDeleteId === todo.id}
          onCancelDelete={() => ctx.onCancelRowDelete(todo.id)}
          onAskDelete={toque ? () => ctx.onRowDelete(todo.id) : undefined}
          deleteRef={track(ctx.deleteRefs, todo.id)}
          ref={track(ctx.panelRefs, todo.id)}
        />
      )}
    </li>
  );
}
