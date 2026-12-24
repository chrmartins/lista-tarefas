import type { Todo } from '@lista-tarefas/contracts';
import { Button } from '@/components/ui/button';
import { useModoLeitura } from '@/domains/conta';
import { DeleteConfirm } from './delete-confirm';
import type { SaveResult } from './todo-draft';
import { linkify } from '../lib/linkify';
import { PRIORITY_LABEL } from '../lib/todo-utils';

function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR');
}

/** Leitura dos detalhes: descrição com links e rodapé com datas, importância e ações. */
export function TodoDetailsRead({ todo, confirmingDelete, onEdit, onDelete, onCancelDelete, onAskDelete, deleteRef }: {
  todo: Todo;
  confirmingDelete: boolean;
  onEdit: () => void;
  onDelete: () => Promise<SaveResult>;
  onCancelDelete: () => void;
  onAskDelete?: () => void;
  deleteRef?: (element: HTMLButtonElement | null) => void;
}) {
  const leitura = useModoLeitura();
  return (
    <>
      <div className="todo-details-body">
        {todo.description ? (
          <p className="todo-description">
            {linkify(todo.description).map((part, index) => part.type === 'link'
              ? <a key={index} href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>
              : part.text)}
          </p>
        ) : <p className="todo-description is-empty">Sem descrição.</p>}
      </div>
      <div className="todo-details-footer">
        <dl>
          <div><dt>Data planejada</dt><dd>{formatDate(todo.plannedDate)}</dd></div>
          <div><dt>Importância</dt><dd>{PRIORITY_LABEL[todo.priority]}</dd></div>
          <div><dt>Criada em</dt><dd>{new Date(todo.createdAt).toLocaleDateString('pt-BR')}</dd></div>
        </dl>
        {!leitura && (
          <div className="todo-footer-actions">
            <Button variant="ghost" className="todo-edit-button" onClick={onEdit}>Editar</Button>
            {onAskDelete && (
              <Button variant="ghost" className="todo-edit-button todo-panel-delete" ref={deleteRef} onClick={onAskDelete}>Excluir</Button>
            )}
          </div>
        )}
        {!leitura && confirmingDelete && <DeleteConfirm onConfirm={onDelete} onCancel={onCancelDelete} />}
      </div>
    </>
  );
}
