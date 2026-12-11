import { useId, type Dispatch, type FormEvent, type RefObject, type SetStateAction } from 'react';
import { MAX_DESCRIPTION_LENGTH, type TodoPriority } from '@lista-tarefas/contracts';
import type { Draft } from './todo-draft';
import { Alert } from '../../components/ui/alert';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { DiscardPrompt } from './todo-discard-prompt';

const COUNTER_FROM = 49000;

function formatCount(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Formulário de edição inline dos detalhes: título, data, importância e descrição. */
export function TodoDetailsEdit({ draft, setDraft, fieldErrors, saveError, saving, leaving, titleRef, keepRef, onSubmit, onCancel, onDiscard, onKeepEditing }: {
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  fieldErrors: { title?: string; plannedDate?: string };
  saveError: string | null;
  saving: boolean;
  leaving: boolean;
  titleRef: RefObject<HTMLInputElement | null>;
  keepRef: RefObject<HTMLButtonElement | null>;
  onSubmit: (event: FormEvent) => Promise<void>;
  onCancel: () => void;
  onDiscard: () => void;
  onKeepEditing: () => void;
}) {
  const uid = useId();
  const titleErrorId = `${uid}-title-error`;
  const dateErrorId = `${uid}-date-error`;
  const counterId = `${uid}-counter`;
  const descriptionLength = draft.description.length;

  return (
    <form className="todo-edit" onSubmit={(event) => void onSubmit(event)} noValidate aria-busy={saving}>
      <div className="todo-edit-body">
        <label className="todo-edit-field">
          <span>Título</span>
          <Input
            ref={titleRef}
            className="flex-none"
            type="text"
            autoComplete="off"
            value={draft.title}
            aria-invalid={fieldErrors.title ? true : undefined}
            aria-describedby={fieldErrors.title ? titleErrorId : undefined}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
          />
        </label>
        {fieldErrors.title && <Alert as="p" id={titleErrorId} role="alert" className="todo-edit-error">{fieldErrors.title}</Alert>}
        <div className="todo-edit-row">
          <label className="todo-edit-field">
            <span>Data planejada</span>
            <Input
              className="flex-none"
              type="date"
              value={draft.plannedDate}
              aria-invalid={fieldErrors.plannedDate ? true : undefined}
              aria-describedby={fieldErrors.plannedDate ? dateErrorId : undefined}
              onChange={(event) => setDraft({ ...draft, plannedDate: event.target.value })}
            />
          </label>
          <label className="todo-edit-field">
            <span>Importância</span>
            <Select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value as TodoPriority })}>
              <option value="alta">Alta</option>
              <option value="media">Média</option>
              <option value="baixa">Baixa</option>
            </Select>
          </label>
        </div>
        {fieldErrors.plannedDate && <Alert as="p" id={dateErrorId} role="alert" className="todo-edit-error">{fieldErrors.plannedDate}</Alert>}
        <label className="todo-edit-field">
          <span>Descrição</span>
          <Textarea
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
        {saveError && <Alert as="p" role="alert" className="todo-edit-error">{saveError}</Alert>}
        {leaving && <DiscardPrompt keepRef={keepRef} onDiscard={onDiscard} onKeepEditing={onKeepEditing} />}
      </div>
      <div className="todo-edit-actions todo-edit-footer">
        <Button type="submit" className="add-button todo-save-button" disabled={saving}>Salvar</Button>
        <Button variant="ghost" disabled={saving} onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}
