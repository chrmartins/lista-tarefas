import { useId, type Dispatch, type FormEvent, type RefObject, type SetStateAction } from 'react';
import { MAX_DESCRIPTION_LENGTH } from '@lista-tarefas/contracts';
import type { Draft } from './todo-draft';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { DiscardPrompt } from './todo-discard-prompt';

const COUNTER_FROM = 49000;

function formatCount(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Formulário de edição inline dos detalhes: só a descrição. */
export function TodoDetailsEdit({ draft, setDraft, saveError, saving, leaving, fieldRef, keepRef, onSubmit, onCancel, onDiscard, onKeepEditing }: {
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  saveError: string | null;
  saving: boolean;
  leaving: boolean;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  keepRef: RefObject<HTMLButtonElement | null>;
  onSubmit: (event: FormEvent) => Promise<void>;
  onCancel: () => void;
  onDiscard: () => void;
  onKeepEditing: () => void;
}) {
  const uid = useId();
  const counterId = `${uid}-counter`;
  const descriptionLength = draft.description.length;

  return (
    <form className="todo-edit" onSubmit={(event) => void onSubmit(event)} noValidate aria-busy={saving}>
      <div className="todo-edit-body">
        <label className="todo-edit-field">
          <span>Descrição</span>
          <Textarea
            ref={fieldRef}
            rows={3}
            maxLength={MAX_DESCRIPTION_LENGTH}
            value={draft.description}
            aria-describedby={counterId}
            onChange={(event) => setDraft({ ...draft, description: event.target.value.slice(0, MAX_DESCRIPTION_LENGTH) })}
          />
        </label>
        <p id={counterId} className="todo-edit-counter" aria-live="polite">
          {descriptionLength >= COUNTER_FROM
            ? `${formatCount(descriptionLength)}/${formatCount(MAX_DESCRIPTION_LENGTH)}${descriptionLength >= MAX_DESCRIPTION_LENGTH ? ' (limite atingido)' : ''}`
            : ''}
        </p>
        {saveError && <Alert role="alert" className="todo-edit-error">{saveError}</Alert>}
        {leaving && <DiscardPrompt keepRef={keepRef} fieldRef={fieldRef} onDiscard={onDiscard} onKeepEditing={onKeepEditing} />}
      </div>
      <div className="todo-edit-actions todo-edit-footer">
        <Button type="submit" className="add-button todo-save-button" disabled={saving}>Salvar</Button>
        <Button variant="ghost" disabled={saving} onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}
