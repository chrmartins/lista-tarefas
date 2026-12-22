import type { RefObject } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { Notice } from './use-notice';

function noticeText(notice: Exclude<Notice, { kind: 'error' }>): string {
  if (notice.kind === 'deleted') return 'Tarefa excluída.';
  if (notice.kind === 'restored') return 'Tarefa restaurada.';
  return notice.count === 1 ? '1 tarefa concluída removida.' : `${notice.count} tarefas concluídas removidas.`;
}

/** Aviso de exclusão (com Desfazer), de restauração ou de erro do servidor. */
export function TodoNotice({ notice, restoreError, updatingIds, undoRef, onHover, onFocus, onUndo }: {
  notice: Notice | null;
  restoreError: string | null;
  updatingIds: Set<number>;
  undoRef: RefObject<HTMLButtonElement | null>;
  onHover: (hover: boolean) => void;
  onFocus: (focus: boolean) => void;
  onUndo: (deleted: { id: number }) => void;
}) {
  return (
    <>
      {notice && notice.kind !== 'error' && (
        <Alert
          as="p"
          role="status"
          className="todo-notice"
          onMouseEnter={() => onHover(true)}
          onMouseLeave={() => onHover(false)}
          onFocus={() => onFocus(true)}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onFocus(false); }}
        >
          {noticeText(notice)}
          {notice.kind === 'deleted' && (
            <Button
              variant="ghost"
              ref={undoRef}
              className="todo-notice-action"
              disabled={updatingIds.has(notice.id)}
              onClick={() => onUndo(notice)}
            >
              Desfazer
            </Button>
          )}
          {notice.kind === 'deleted' && restoreError && <Alert as="span" role="alert" className="todo-notice-error">{restoreError}</Alert>}
        </Alert>
      )}
      {notice?.kind === 'error' && <Alert as="p" role="alert" className="todo-error">{notice.text}</Alert>}
    </>
  );
}
