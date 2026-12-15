import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { UndoNotice } from './use-undo-notice';

/** Aviso fixo (o Desfazer em andamento fica `aria-disabled`, não `disabled`, para o foco não cair no `body`) no pé da tela: "Recado excluído." com "Desfazer" e, se o Desfazer falhar, o motivo (`role="alert"`). */
export function MuralNotice({ notice, onHover, onFocus, onUndo }: {
  notice: UndoNotice | null;
  onHover: (hover: boolean) => void;
  onFocus: (focus: boolean) => void;
  onUndo: (id: number) => void;
}) {
  if (!notice) return null;
  return (
    <Alert
      role="status"
      className="mural-notice"
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onFocus={() => onFocus(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onFocus(false); }}
    >
      <span>Recado excluído.</span>
      {!notice.expired && (
        <Button variant="ghost" className="mural-notice-action" aria-disabled={notice.restoring || undefined} onClick={() => { if (!notice.restoring) onUndo(notice.id); }}>
          Desfazer
        </Button>
      )}
      {notice.error && <Alert as="span" role="alert" className="mural-notice-error">{notice.error}</Alert>}
    </Alert>
  );
}
