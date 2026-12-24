import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

/** O recado aberto só para leitura (modo leitura): o texto inteiro, sem campo nem barra de edição. */
export function NoteReader({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent showCloseButton={false} className="note-reader">
        <DialogTitle className="note-reader-title">Recado</DialogTitle>
        <p className="note-reader-text">{text || 'Recado vazio'}</p>
        <Button variant="ghost" className="note-reader-close" onClick={onClose}>Fechar</Button>
      </DialogContent>
    </Dialog>
  );
}
