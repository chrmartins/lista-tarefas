import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

/** O recado aberto só para leitura (modo leitura): o texto inteiro, sem campo nem barra de edição. */
export function NoteReader({ text, onClose }: { text: string; onClose: () => void }) {
  const titleId = useId();
  return (
    <Dialog labelledBy={titleId} onRequestClose={onClose} className="note-reader">
      <h2 id={titleId} className="note-reader-title">Recado</h2>
      <p className="note-reader-text">{text || 'Recado vazio'}</p>
      <Button variant="ghost" className="note-reader-close" onClick={onClose}>Fechar</Button>
    </Dialog>
  );
}
