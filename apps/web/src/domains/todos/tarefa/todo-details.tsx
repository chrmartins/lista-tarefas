'use client';

import { forwardRef, useImperativeHandle, useRef, type MutableRefObject } from 'react';
import type { Todo, UpdateTodoInput } from '@lista-tarefas/contracts';
import { DeleteConfirm } from './delete-confirm';
import { TodoDetailsEdit } from './todo-details-edit';
import { TodoDetailsRead } from './todo-details-read';
import type { SaveResult } from './todo-draft';
import { useDetailsEdit } from './use-details-edit';

export type { SaveResult } from './todo-draft';

type Props = {
  todo: Todo;
  id: string;
  /** Preenchido enquanto a edição está suja: o painel o usa para decidir se pergunta antes de fechar ou trocar. */
  dirtyRef: MutableRefObject<boolean>;
  /** O painel pediu para sair (fechar ou abrir outra tarefa) com a edição suja: mostra o aviso. */
  leaving: boolean;
  onDiscard: () => void;
  onKeepEditing: () => void;
  onSave: (changes: UpdateTodoInput) => Promise<SaveResult>;
  /** Exclui a tarefa; em sucesso o painel é desmontado por quem chama. */
  onDelete: () => Promise<SaveResult>;
  /** A lixeira da linha pediu a exclusão: a confirmação ocupa o rodapé do painel. */
  confirmingDelete: boolean;
  /** Fecha a confirmação; quem chama devolve o foco à lixeira. */
  onCancelDelete: () => void;
  /** No toque a linha não tem lixeira: o painel mostra "Excluir". */
  onAskDelete?: () => void;
  deleteRef?: (element: HTMLButtonElement | null) => void;
};

/** Painel de detalhes da tarefa: leitura (descrição com links e rodapé) e edição inline. */
export const TodoDetails = forwardRef<HTMLElement, Props>(function TodoDetails(
  { todo, id, dirtyRef, leaving, onDiscard, onKeepEditing, onSave, onDelete, confirmingDelete, onCancelDelete, onAskDelete, deleteRef },
  ref,
) {
  const sectionRef = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => sectionRef.current as HTMLElement);
  const edit = useDetailsEdit({ todo, sectionRef, dirtyRef, leaving, onKeepEditing, onSave });

  return (
    <section ref={sectionRef} id={id} className="todo-details" role="region" aria-label={`Detalhes de ${todo.title}`} tabIndex={-1} onKeyDown={edit.onKeyDown}>
      {edit.editing ? (
        <TodoDetailsEdit
          draft={edit.draft}
          setDraft={edit.setDraft}
          saveError={edit.saveError}
          saving={edit.saving}
          leaving={leaving}
          fieldRef={edit.fieldRef}
          keepRef={edit.keepRef}
          onSubmit={edit.save}
          onCancel={edit.stopEditing}
          onDiscard={onDiscard}
          onKeepEditing={edit.keepEditing}
        />
      ) : null}
      {edit.editing && confirmingDelete && <DeleteConfirm onConfirm={onDelete} onCancel={onCancelDelete} />}
      {edit.editing ? null : (
        <TodoDetailsRead todo={todo} confirmingDelete={confirmingDelete} onEdit={edit.startEditing} onDelete={onDelete} onCancelDelete={onCancelDelete} onAskDelete={onAskDelete} deleteRef={deleteRef} />
      )}
    </section>
  );
});
