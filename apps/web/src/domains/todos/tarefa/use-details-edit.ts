import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MutableRefObject, type RefObject } from 'react';
import type { Todo, UpdateTodoInput } from '@lista-tarefas/contracts';
import { changesOf, draftOf, type Draft, type SaveResult } from './todo-draft';

/** Estado e regras da edição inline do painel de detalhes (rascunho, validação, envio, Esc, foco). */
export function useDetailsEdit({ todo, sectionRef, dirtyRef, leaving, onKeepEditing, onSave }: {
  todo: Todo;
  sectionRef: RefObject<HTMLElement | null>;
  dirtyRef: MutableRefObject<boolean>;
  leaving: boolean;
  onKeepEditing: () => void;
  onSave: (changes: UpdateTodoInput) => Promise<SaveResult>;
}) {
  const [editing, setEditing] = useState(false);
  const [original, setOriginal] = useState<Draft>(() => draftOf(todo));
  const [draft, setDraft] = useState<Draft>(() => draftOf(todo));
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const sendingRef = useRef(false);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const focusPanel = useRef(false);
  const dirty = editing && Object.keys(changesOf(original, draft)).length > 0;

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty, dirtyRef]);
  useEffect(() => () => {
    dirtyRef.current = false;
  }, [dirtyRef]);

  useEffect(() => {
    const field = fieldRef.current;
    if (!editing || !field) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, [editing]);

  useEffect(() => {
    if (!editing && focusPanel.current) {
      focusPanel.current = false;
      sectionRef.current?.focus();
    }
  }, [editing, sectionRef]);

  useEffect(() => {
    if (leaving) keepRef.current?.focus();
  }, [leaving]);

  function startEditing() {
    const initial = draftOf(todo);
    setOriginal(initial);
    setDraft(initial);
    setSaveError(null);
    setEditing(true);
  }

  function stopEditing() {
    focusPanel.current = true;
    setEditing(false);
  }

  function keepEditing() {
    onKeepEditing();
    fieldRef.current?.focus();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (sendingRef.current) return;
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

  return { editing, draft, setDraft, saveError, saving, fieldRef, keepRef, startEditing, stopEditing, keepEditing, save, onKeyDown };
}
