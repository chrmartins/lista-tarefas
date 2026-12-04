'use client';

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type FormEvent, type KeyboardEvent, type MutableRefObject } from 'react';
import {
  finalCreateTodoSchema,
  INVALID_TITLE_MESSAGE,
  MAX_DESCRIPTION_LENGTH,
  type Todo,
  type TodoPriority,
  type UpdateTodoInput,
} from '@lista-tarefas/contracts';
import { DeleteConfirm } from './delete-confirm';
import { linkify } from './linkify';

const PRIORITY_LABEL = { alta: 'Alta', media: 'Média', baixa: 'Baixa' } as const;
const COUNTER_FROM = 49000;
export const INVALID_DATE_MESSAGE = 'Informe uma data válida.';

function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR');
}

function formatCount(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

type Draft = { title: string; plannedDate: string; priority: TodoPriority; description: string };
export type SaveResult = { ok: true } | { ok: false; message: string };

function draftOf(todo: Todo): Draft {
  return { title: todo.title, plannedDate: todo.plannedDate, priority: todo.priority, description: todo.description ?? '' };
}

/** Só os campos que mudaram em relação ao início da edição (título e descrição comparados aparados). */
function changesOf(original: Draft, draft: Draft): Extract<UpdateTodoInput, { title?: string }> {
  const changes: Record<string, string> = {};
  if (draft.title.trim() !== original.title.trim()) changes.title = draft.title.trim();
  if (draft.plannedDate !== original.plannedDate) changes.plannedDate = draft.plannedDate;
  if (draft.priority !== original.priority) changes.priority = draft.priority;
  if (draft.description.trim() !== original.description.trim()) changes.description = draft.description.trim();
  return changes;
}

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
};

/** Painel de detalhes da tarefa: leitura (descrição com links e rodapé) e edição inline. */
export const TodoDetails = forwardRef<HTMLElement, Props>(function TodoDetails(
  { todo, id, dirtyRef, leaving, onDiscard, onKeepEditing, onSave, onDelete, confirmingDelete, onCancelDelete },
  ref,
) {
  const sectionRef = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => sectionRef.current as HTMLElement);
  const [editing, setEditing] = useState(false);
  const [original, setOriginal] = useState<Draft>(() => draftOf(todo));
  const [draft, setDraft] = useState<Draft>(() => draftOf(todo));
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; plannedDate?: string }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const sendingRef = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const focusPanel = useRef(false);
  const uid = useId();
  const dirty = editing && Object.keys(changesOf(original, draft)).length > 0;

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty, dirtyRef]);
  useEffect(() => () => {
    dirtyRef.current = false;
  }, [dirtyRef]);

  useEffect(() => {
    if (editing) titleRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    if (!editing && focusPanel.current) {
      focusPanel.current = false;
      sectionRef.current?.focus();
    }
  }, [editing]);

  useEffect(() => {
    if (leaving) keepRef.current?.focus();
  }, [leaving]);


  function startEditing() {
    const initial = draftOf(todo);
    setOriginal(initial);
    setDraft(initial);
    setFieldErrors({});
    setSaveError(null);
    setEditing(true);
  }

  function stopEditing() {
    focusPanel.current = true;
    setEditing(false);
  }

  function keepEditing() {
    onKeepEditing();
    titleRef.current?.focus();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (sendingRef.current) return;
    const parsed = finalCreateTodoSchema.shape;
    const errors: { title?: string; plannedDate?: string } = {};
    if (!parsed.title.safeParse(draft.title).success) errors.title = INVALID_TITLE_MESSAGE;
    if (!parsed.plannedDate.safeParse(draft.plannedDate).success) errors.plannedDate = INVALID_DATE_MESSAGE;
    setFieldErrors(errors);
    if (errors.title || errors.plannedDate) return;
    setSaveError(null);
    const changes = changesOf(original, draft);
    if (Object.keys(changes).length === 0) {
      stopEditing();
      return;
    }
    sendingRef.current = true;
    setSaving(true);
    const result = await onSave(changes as UpdateTodoInput);
    sendingRef.current = false;
    setSaving(false);
    if (result.ok) stopEditing();
    else setSaveError(result.message);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (!editing) return;
    event.stopPropagation();
    if (leaving) keepEditing();
    else if (!saving) stopEditing();
  }

  const titleErrorId = `${uid}-title-error`;
  const dateErrorId = `${uid}-date-error`;
  const counterId = `${uid}-counter`;
  const descriptionLength = draft.description.length;

  return (
    <section ref={sectionRef} id={id} className="todo-details" role="region" aria-label={`Detalhes de ${todo.title}`} tabIndex={-1} onKeyDown={onKeyDown}>
      {editing ? (
        <form className="todo-edit" onSubmit={(event) => void save(event)} noValidate aria-busy={saving}>
          <div className="todo-edit-body">
            <label className="todo-edit-field">
              <span>Título</span>
              <input
                ref={titleRef}
                type="text"
                autoComplete="off"
                value={draft.title}
                aria-invalid={fieldErrors.title ? true : undefined}
                aria-describedby={fieldErrors.title ? titleErrorId : undefined}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              />
            </label>
            {fieldErrors.title && <p id={titleErrorId} role="alert" className="todo-edit-error">{fieldErrors.title}</p>}
            <div className="todo-edit-row">
              <label className="todo-edit-field">
                <span>Data planejada</span>
                <input
                  type="date"
                  value={draft.plannedDate}
                  aria-invalid={fieldErrors.plannedDate ? true : undefined}
                  aria-describedby={fieldErrors.plannedDate ? dateErrorId : undefined}
                  onChange={(event) => setDraft({ ...draft, plannedDate: event.target.value })}
                />
              </label>
              <label className="todo-edit-field">
                <span>Importância</span>
                <select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value as TodoPriority })}>
                  <option value="alta">Alta</option>
                  <option value="media">Média</option>
                  <option value="baixa">Baixa</option>
                </select>
              </label>
            </div>
            {fieldErrors.plannedDate && <p id={dateErrorId} role="alert" className="todo-edit-error">{fieldErrors.plannedDate}</p>}
            <label className="todo-edit-field">
              <span>Descrição</span>
              <textarea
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
            {saveError && <p role="alert" className="todo-edit-error">{saveError}</p>}
            {leaving && (
              <div role="alertdialog" aria-labelledby={`${uid}-discard`} className="todo-discard">
                <p id={`${uid}-discard`}>Descartar alterações?</p>
                <div className="todo-edit-actions">
                  <button type="button" onClick={onDiscard}>Descartar</button>
                  <button type="button" ref={keepRef} onClick={keepEditing}>Continuar editando</button>
                </div>
              </div>
            )}
          </div>
          <div className="todo-edit-actions todo-edit-footer">
            <button type="submit" className="add-button todo-save-button" disabled={saving}>Salvar</button>
            <button type="button" disabled={saving} onClick={stopEditing}>Cancelar</button>
          </div>
        </form>
      ) : null}
      {editing && confirmingDelete && <DeleteConfirm onConfirm={onDelete} onCancel={onCancelDelete} />}
      {editing ? null : (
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
            {confirmingDelete ? (
              <DeleteConfirm className="todo-footer-confirm" onConfirm={onDelete} onCancel={onCancelDelete} />
            ) : (
              <div className="todo-footer-actions">
                <button type="button" className="todo-edit-button" onClick={startEditing}>Editar</button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
});
