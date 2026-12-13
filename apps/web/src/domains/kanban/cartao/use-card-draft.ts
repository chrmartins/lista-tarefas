import { useState } from 'react';
import type { CardValues } from '../dados/use-card-actions';

export const EMPTY_TITLE_MESSAGE = 'Informe um título de 1 a 200 caracteres.';

/** O rascunho do diálogo: título e descrição, se já difere do original (sujo) e a validação ao salvar. */
export function useCardDraft(initial: CardValues) {
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [error, setError] = useState<string | null>(null);

  const dirty = title.trim() !== initial.title.trim() || description.trim() !== initial.description.trim();

  /** Os valores aparados, ou `null` (com o erro à vista) se o título está vazio. */
  function validate(): CardValues | null {
    const trimmed = title.trim();
    if (!trimmed) {
      setError(EMPTY_TITLE_MESSAGE);
      return null;
    }
    setError(null);
    return { title: trimmed, description: description.trim() };
  }

  return {
    title,
    description,
    error,
    dirty,
    setTitle: (value: string) => { setTitle(value); setError(null); },
    setDescription,
    validate,
  };
}
