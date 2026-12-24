'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { MAX_CARD_DESCRIPTION_LENGTH, MAX_CARD_TITLE_LENGTH } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { SelectField } from '@/components/select-field';
import { Textarea } from '@/components/ui/textarea';
import { useModoLeitura } from '@/domains/conta';
import type { CardValues } from '../dados/use-card-actions';
import { DeletePrompt, DiscardPrompt } from './card-prompts';
import { useCardDraft } from './use-card-draft';

type Props = {
  /** Os valores de um cartão existente; sem eles, é um cartão novo (em branco, sem Excluir). */
  card?: CardValues;
  /** As raias que recebem o cartão novo (já confirmadas, na ordem do quadro); só vale sem `card`: então o campo "Raia" aparece. */
  lanes?: Array<{ id: number; name: string }>;
  /** O nome da raia do cartão existente, mostrado em texto (sem campo). */
  laneName?: string;
  onSave: (values: CardValues, laneId?: number) => void;
  onDelete?: () => void;
  onClose: () => void;
};

/**
 * A tela do cartão em tela quase cheia, nova (com o campo "Raia") ou existente: barra fina no topo (nome da tela e Fechar),
 * uma coluna de leitura centralizada (título grande sem caixa, a raia como propriedade, a descrição ocupando a altura e rolando
 * por dentro) e rodapé (Excluir cartão à esquerda; dica do atalho, Salvar e Cancelar à direita). Ctrl/Cmd+Enter salva.
 */
export function CardDialog({ card, lanes, laneName, onSave, onDelete, onClose }: Props) {
  // Em modo leitura o cartão existente só se lê: campos travados, sem Salvar, Excluir nem Cancelar.
  const somenteLeitura = useModoLeitura() && Boolean(card);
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
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();

  // O foco começa no título (cartão novo) ou na descrição, com o cursor no fim (cartão existente). Quem chama é o
  // `Dialog`, quando o conteúdo já está na tela (ele monta num portal, um render depois).
  function initialFocus() {
    if (!card) return titleRef.current;
    const field = descriptionRef.current;
    field?.setSelectionRange(field.value.length, field.value.length);
    return field;
  }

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

  function submit(event: { preventDefault: () => void }) {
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

  function onFormKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit(event);
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) requestClose(); }}>
      <DialogContent showCloseButton={false} aria-modal="true" initialFocus={initialFocus} className="kanban-dialog">
      <form onSubmit={submit} onKeyDown={onFormKeyDown} noValidate className="kanban-dialog-form">
        <div className="kanban-dialog-bar">
          <DialogTitle className="kanban-dialog-heading">{card ? 'Cartão' : 'Novo cartão'}</DialogTitle>
          <Button variant="ghost" className="icon-button kanban-dialog-close" aria-label="Fechar" onClick={requestClose}><span aria-hidden="true">✕</span></Button>
        </div>
        <div className="kanban-dialog-main">
          <div className="kanban-dialog-column">
            <label htmlFor={titleId} className="sr-only">Título</label>
            <Input
              ref={titleRef}
              id={titleId}
              autoComplete="off"
              placeholder="Título do cartão"
              maxLength={MAX_CARD_TITLE_LENGTH}
              value={draft.title}
              readOnly={somenteLeitura}
              onChange={(event) => { lastField.current = 'title'; draft.setTitle(event.target.value); }}
              onFocus={() => { lastField.current = 'title'; }}
              aria-invalid={draft.error ? true : undefined}
              aria-describedby={draft.error ? errorId : undefined}
              className="kanban-dialog-title-input"
            />
            {draft.error && <Alert id={errorId} role="alert" className="kanban-alert kanban-form-error">{draft.error}</Alert>}
            <div className="kanban-dialog-props">
              {!card && lanes && (
                <>
                  <label htmlFor={laneFieldId} className="kanban-dialog-prop-label">Raia</label>
                  <SelectField id={laneFieldId} value={String(laneId)} options={lanes.map((lane) => ({ value: String(lane.id), label: lane.name }))}
                    onValueChange={(next) => setLaneId(Number(next))} className="kanban-dialog-chip" />
                </>
              )}
              {card && laneName && (
                <>
                  <span className="kanban-dialog-prop-label">Raia</span>
                  <span className="kanban-dialog-chip">{laneName}</span>
                </>
              )}
            </div>
            <label htmlFor={descriptionId} className="sr-only">Descrição</label>
            <Textarea
              ref={descriptionRef}
              id={descriptionId}
              placeholder="Adicione uma descrição…"
              maxLength={MAX_CARD_DESCRIPTION_LENGTH}
              value={draft.description}
              readOnly={somenteLeitura}
              onChange={(event) => { lastField.current = 'description'; draft.setDescription(event.target.value); }}
              onFocus={() => { lastField.current = 'description'; }}
              className="kanban-dialog-description"
            />
          </div>
        </div>
        <div className="kanban-dialog-bottom">
          {prompt === 'discard' && (
            <DiscardPrompt onDiscard={onClose} onKeepEditing={() => { setPrompt(null); focusField(); }} />
          )}
          {prompt === 'delete' && onDelete && (
            <DeletePrompt onConfirm={() => { if (sent.current) return; sent.current = true; onDelete(); }} onCancel={() => { focusDelete.current = true; setPrompt(null); }} />
          )}
          {!prompt && !somenteLeitura && (
            <div className="kanban-dialog-actions">
              {onDelete && <Button ref={deleteRef} variant="destructive" className="kanban-dialog-delete" onClick={() => setPrompt('delete')}>Excluir cartão</Button>}
              <span className="kanban-dialog-hint" aria-hidden="true"><kbd>Ctrl</kbd> ou <kbd>⌘</kbd> + <kbd>Enter</kbd> salva</span>
              <Button className="add-button" type="submit">Salvar</Button>
              <Button variant="ghost" onClick={requestClose}>Cancelar</Button>
            </div>
          )}
        </div>
      </form>
      </DialogContent>
    </Dialog>
  );
}
