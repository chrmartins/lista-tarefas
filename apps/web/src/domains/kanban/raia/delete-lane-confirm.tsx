import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';

export type LaneTarget = { id: number; name: string };

/**
 * "Apagar a raia X?" dentro da raia (`alertdialog`, foco em Cancelar, Esc cancela). Com cartões, diz quantos há e pede para
 * onde levá-los ("Mover todos para", a primeira das outras raias já escolhida): não existe apagar junto com os cartões.
 */
export function DeleteLaneConfirm({ name, count, targets, onConfirm, onCancel }: {
  name: string;
  count: number;
  targets: LaneTarget[];
  onConfirm: (moveCardsTo?: number) => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const selectId = useId();
  const [target, setTarget] = useState(String(targets[0]?.id ?? ''));
  const cancelRef = useRef<HTMLButtonElement>(null);
  const withCards = count > 0;

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  function confirm() {
    onConfirm(withCards ? Number(target) : undefined);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onCancel();
  }

  return (
    <Alert role="alertdialog" aria-labelledby={titleId} className="kanban-prompt rounded-none" onKeyDown={onKeyDown}>
      <p id={titleId}>
        {withCards
          ? `A raia “${name}” tem ${count} ${count === 1 ? 'cartão' : 'cartões'}. Para onde levá-${count === 1 ? 'lo' : 'los'} antes de apagar?`
          : `Apagar a raia “${name}”?`}
      </p>
      {withCards && (
        <div className="kanban-prompt-target">
          <label htmlFor={selectId}>Mover todos para</label>
          <Select id={selectId} value={target} onChange={(event) => setTarget(event.target.value)}>
            {targets.map((lane) => <option key={lane.id} value={lane.id}>{lane.name}</option>)}
          </Select>
        </div>
      )}
      <div className="kanban-dialog-actions">
        <Button variant="destructive" onClick={confirm}>{withCards ? 'Mover e apagar' : 'Apagar'}</Button>
        <Button variant="ghost" ref={cancelRef} onClick={onCancel}>Cancelar</Button>
      </div>
    </Alert>
  );
}
