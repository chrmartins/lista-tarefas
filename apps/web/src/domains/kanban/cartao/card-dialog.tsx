'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { MAX_CARD_DESCRIPTION_LENGTH, MAX_CARD_TITLE_LENGTH } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { CardValues } from '../dados/use-card-actions';
import { DeletePrompt, DiscardPrompt } from './card-prompts';
import { useCardDraft } from './use-card-draft';

type Props = {
  /** Os valores de um cartão existente; sem eles, é um cartão novo (em branco, sem Excluir). */
  card?: CardValues;
  /** As raias que recebem o cartão novo (já confirmadas, na ordem do quadro); só vale sem `card`: então o campo "Raia" aparece. */
  lanes?: Array<{ id: number; name: string }>;
  onSave: (values: CardValues, laneId?: number) => void;
  onDelete?: () => void;
  onClose: () => void;
};

/** A tela do cartão, nova (com o campo "Raia") ou existente: título, descrição, Salvar, Cancelar e, num cartão existente, Excluir com confirmação. */
export function CardDialog({ card, lanes, onSave, onDelete, onClose }: Props) {
  const draft = useCardDraft(card ?? { title: '', description: '' });
  const [prompt, setPrompt] = useState<'discard' | 'delete' | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const lastField = useRef<'title' | 'description'>('title');
  const [laneId, setLaneId] = useState(lanes?.[0]?.id);
  const sent = useRef(false);
  const laneFieldId = useId();
  const focusDelete = useRef(false);
  const headingId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();

  // Depois do `showModal` (efeito do Dialog, filho, que roda antes deste): o foco começa no título.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  // O botão Excluir só volta ao DOM depois que a confirmação some: o foco espera esse render.
  useEffect(() => {
    if (!prompt && focusDelete.current) {
      focusDelete.current = false;
      deleteRef.current?.focus();
    }
  }, [prompt]);

  function focusField() {
    (lastField.current === 'description' ? descriptionRef : titleRef).current?.focus();
  }

  function requestClose() {
    if (prompt) return;
    if (draft.dirty) setPrompt('discard');
    else onClose();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sent.current || prompt) return;
    const values = draft.validate();
    if (!values) {
      titleRef.current?.focus();
      return;
    }
    sent.current = true;
    onSave(values, laneId);
  }

  return (
    <Dialog labelledBy={headingId} onRequestClose={requestClose} className="kanban-dialog">
      <h2 id={headingId} className="kanban-dialog-title">{card ? 'Cartão' : 'Novo cartão'}</h2>
      <form onSubmit={submit} noValidate className="kanban-dialog-form">
        {!card && lanes && (
          <>
            <label htmlFor={laneFieldId}>Raia</label>
            <Select id={laneFieldId} value={laneId} onChange={(event) => setLaneId(Number(event.target.value))}>
              {lanes.map((lane) => <option key={lane.id} value={lane.id}>{lane.name}</option>)}
            </Select>
          </>
        )}
        <label htmlFor={titleId}>Título</label>
        <Input
          ref={titleRef}
          id={titleId}
          autoComplete="off"
          maxLength={MAX_CARD_TITLE_LENGTH}
          value={draft.title}
          onChange={(event) => draft.setTitle(event.target.value)}
          onFocus={() => { lastField.current = 'title'; }}
          aria-invalid={draft.error ? true : undefined}
          aria-describedby={draft.error ? errorId : undefined}
        />
        {draft.error && <Alert as="p" id={errorId} role="alert" className="kanban-alert kanban-form-error">{draft.error}</Alert>}
        <label htmlFor={descriptionId}>Descrição</label>
        <Textarea
          ref={descriptionRef}
          id={descriptionId}
          rows={6}
          maxLength={MAX_CARD_DESCRIPTION_LENGTH}
          value={draft.description}
          onChange={(event) => draft.setDescription(event.target.value)}
          onFocus={() => { lastField.current = 'description'; }}
        />
        {prompt === 'discard' && (
          <DiscardPrompt onDiscard={onClose} onKeepEditing={() => { setPrompt(null); focusField(); }} />
        )}
        {prompt === 'delete' && onDelete && (
          <DeletePrompt onConfirm={() => { if (sent.current) return; sent.current = true; onDelete(); }} onCancel={() => { focusDelete.current = true; setPrompt(null); }} />
        )}
        {!prompt && (
          <div className="kanban-dialog-actions">
            {onDelete && <Button ref={deleteRef} variant="destructive" className="kanban-dialog-delete" onClick={() => setPrompt('delete')}>Excluir</Button>}
            <Button type="submit">Salvar</Button>
            <Button variant="ghost" onClick={requestClose}>Cancelar</Button>
          </div>
        )}
      </form>
    </Dialog>
  );
}
