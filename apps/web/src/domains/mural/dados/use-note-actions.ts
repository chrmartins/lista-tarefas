import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { DEFAULT_NOTE_COLOR, DEFAULT_NOTE_HEIGHT, DEFAULT_NOTE_WIDTH, type Note, type NoteColor } from '@lista-tarefas/contracts';
import { WriteQueue } from '@/lib/write-queue';
import { firstFreeSpot } from '../lib/geometria';
import { byPosition, moverNaOrdem, voltarOrdem } from '../lib/ordem';
import { deleteNote, patchNote, postMove, postNote, RejectedError, restoreNote } from './mural-api';
import { NOTES_KEY } from './use-mural';

export type NoteResult = { ok: true } | { ok: false; message: string };
export type Geometry = Partial<Pick<Note, 'x' | 'y' | 'width' | 'height'>>;
export type RestoreResult = { ok: true } | { ok: false; message: string; expired: boolean };

/** Largura usada quando o mural ainda não foi medido (servidor, jsdom). */
const LARGURA_PADRAO = 60;

/** Por cliente de cache: a fila própria do mural (os pedidos de um recado nunca chegam fora de ordem) e o id provisório de cada recado criado. */
const queues = new WeakMap<QueryClient, WriteQueue>();
const aliases = new WeakMap<QueryClient, Map<number, number>>();
let nextDraftId = -1;
/** Rascunhos criados na grade: vão para o início (o `POST` leva `position: 0`). */
const draftsAtStart = new Set<number>();
/** Conta os movimentos na grade: só o último volta a ordem se o servidor recusar (com outro depois, o "antes" já não vale). */
let moveCount = 0;

function perClient<T>(map: WeakMap<QueryClient, T>, client: QueryClient, create: () => T): T {
  let value = map.get(client);
  if (value === undefined) {
    value = create();
    map.set(client, value);
  }
  return value;
}

/** Mensagem visível: o texto do servidor nos 4xx, "Tente novamente." no resto; cita o recado pelo texto. */
function failed(action: string, text: string, error: unknown): { ok: false; message: string } {
  const base = `Não foi possível ${action} recado ${text ? `“${text}”` : 'vazio'}.`;
  return { ok: false, message: `${base} ${error instanceof RejectedError ? error.message : 'Tente novamente.'}` };
}

/**
 * Criar, salvar o texto, mudar a cor, excluir e restaurar recados de forma otimista: o cache muda na hora e o pedido
 * entra na fila do mural. Se o servidor recusar, só o que a ação mexeu volta; no 404 o recado sai da tela e a lista é
 * buscada de novo quando a fila esvazia. O rascunho de "+ Novo recado" vive no cache com id negativo e só vai ao
 * servidor quando a edição fecha (com ou sem texto).
 */
export function useNoteActions() {
  const client = useQueryClient();
  const queue = perClient(queues, client, () => new WriteQueue());
  const keys = perClient(aliases, client, () => new Map<number, number>());
  const notesNow = () => client.getQueryData<Note[]>(NOTES_KEY) ?? [];
  const edit = (change: (notes: Note[]) => Note[]) => client.setQueryData<Note[]>(NOTES_KEY, (notes) => notes && change(notes));
  const patchLocal = (id: number, change: Partial<Note>, when: (note: Note) => boolean = () => true) =>
    edit((notes) => notes.map((note) => (note.id === id && when(note) ? { ...note, ...change } : note)));
  const drop = (id: number) => edit((notes) => notes.filter((note) => note.id !== id));
  // Só espera a carga em andamento ser cancelada quando há uma: sem ela, o cache muda no mesmo clique.
  const settle = async () => {
    if (client.isFetching({ queryKey: NOTES_KEY }) > 0) await client.cancelQueries({ queryKey: NOTES_KEY });
  };

  async function write<T>(action: string, text: string, id: number, request: () => Promise<T>, revert: () => void): Promise<{ ok: true; value: T } | { ok: false; message: string }> {
    try {
      return { ok: true, value: await queue.enqueue(request) };
    } catch (error) {
      const notFound = error instanceof RejectedError && error.status === 404;
      if (notFound) drop(id);
      else revert();
      if (!queue.idle || notFound) queue.needsRefetch = true;
      return failed(action, text, error);
    } finally {
      if (queue.idle && queue.needsRefetch) {
        queue.needsRefetch = false;
        void client.invalidateQueries({ queryKey: NOTES_KEY });
      }
    }
  }

  /** Chave estável do recado na tela: o recado criado mantém a do rascunho depois de receber o id do servidor. */
  const keyOf = (id: number) => keys.get(id) ?? id;

  /**
   * Rascunho vazio, amarelo, 14x14, no primeiro espaço livre e por cima dos outros; devolve o id provisório. Na grade
   * (`atStart`) ele entra no início, e o espaço livre é o de um mural de 60rem (onde aparece ao abrir no computador).
   */
  function addDraft(largura: number | null, atStart = false): number {
    const notes = notesNow();
    const id = nextDraftId--;
    const spot = firstFreeSpot(notes, (atStart ? null : largura) ?? LARGURA_PADRAO);
    const z = notes.reduce((top, note) => Math.max(top, note.z), 0) + 1;
    const now = new Date().toISOString();
    const draft = (position: number): Note => ({
      id, text: '', color: DEFAULT_NOTE_COLOR, ...spot, width: DEFAULT_NOTE_WIDTH, height: DEFAULT_NOTE_HEIGHT, z, position, createdAt: now, updatedAt: now,
    });
    if (atStart) draftsAtStart.add(id);
    edit((current) => (atStart
      ? [draft(0), ...[...current].sort(byPosition).map((note, index) => ({ ...note, position: index + 1 }))]
      : [...current, draft(current.length)]));
    return id;
  }

  /** Tira o rascunho sem pedido nenhum (nunca foi ao servidor). */
  const discardDraft = (id: number) => drop(id);

  /** Fecha o rascunho (com ou sem texto): `POST` com texto, cor, posição e tamanho; o recado passa a ter o id do servidor. */
  async function createNote(id: number, text: string): Promise<NoteResult> {
    await settle();
    const draft = notesNow().find((note) => note.id === id);
    if (!draft) return { ok: true };
    patchLocal(id, { text });
    const { color, x, y, width, height } = draft;
    const atStart = draftsAtStart.delete(id);
    const result = await write('criar o', text, id, () => postNote({ text, color, x, y, width, height, ...(atStart ? { position: 0 } : {}) }), () => drop(id));
    if (!result.ok) return result;
    keys.set(result.value.id, keyOf(id));
    edit((notes) => notes.map((note) => (note.id === id ? result.value : note)));
    return { ok: true };
  }

  async function saveText(id: number, text: string): Promise<NoteResult> {
    await settle();
    const before = notesNow().find((note) => note.id === id)?.text;
    if (before === undefined || before === text) return { ok: true };
    patchLocal(id, { text });
    return write('salvar o', before, id, () => patchNote(id, { text }), () => patchLocal(id, { text: before }, (note) => note.text === text));
  }

  /** Muda a cor na hora; no rascunho, só na tela (ele ainda não existe no servidor). */
  async function changeColor(id: number, color: NoteColor): Promise<NoteResult> {
    await settle();
    const note = notesNow().find((found) => found.id === id);
    if (!note || note.color === color) return { ok: true };
    patchLocal(id, { color });
    if (id < 0) return { ok: true };
    return write('mudar a cor do', note.text, id, () => patchNote(id, { color }), () => patchLocal(id, { color: note.color }, (found) => found.color === color));
  }

  /** Exclui: o recado some antes do pedido; se o servidor recusar, volta ao lugar. */
  async function removeNote(id: number): Promise<NoteResult> {
    await settle();
    const note = notesNow().find((found) => found.id === id);
    if (!note) return { ok: true };
    drop(id);
    return write('excluir o', note.text, id, () => deleteNote(id), () => edit((notes) => (notes.some((found) => found.id === id) ? notes : [...notes, note].sort(byPosition))));
  }

  /**
   * Muda posição ou tamanho (ou só traz para a frente, com `front`) e sobe a camada na hora, como o servidor faz; o
   * `PATCH` leva só o que mudou (ou `{ front: true }`). Se o servidor recusar, posição, tamanho e camada voltam.
   */
  async function reshape(id: number, action: string, change: Geometry, front = false): Promise<NoteResult> {
    await settle();
    const notes = notesNow();
    const note = notes.find((found) => found.id === id);
    if (!note) return { ok: true };
    const top = notes.reduce((max, other) => (other.id === id ? max : Math.max(max, other.z)), 0);
    const next: Partial<Note> = { ...change, ...(note.z <= top ? { z: top + 1 } : {}) };
    const fields = Object.keys(next) as Array<keyof Geometry | 'z'>;
    if (fields.length === 0 && !front) return { ok: true };
    const before = Object.fromEntries(fields.map((field) => [field, note[field]])) as Partial<Note>;
    patchLocal(id, next);
    return write(action, note.text, id, () => patchNote(id, front ? { front: true } : change), () =>
      patchLocal(id, before, (found) => fields.every((field) => found[field] === next[field])));
  }

  /**
   * Muda o recado de lugar na grade (`index` entre os recados salvos): a ordem muda na hora, sem mexer na camada, e o
   * `move` entra na fila. Se o servidor recusar, a ordem volta à de antes (só no último movimento feito).
   */
  async function moveNote(id: number, index: number): Promise<NoteResult> {
    await settle();
    const notes = notesNow();
    const note = notes.find((found) => found.id === id);
    if (!note) return { ok: true };
    const before = [...notes].sort(byPosition).map((found) => found.id);
    edit((current) => moverNaOrdem(current, id, index));
    const version = ++moveCount;
    return write('mover o', note.text, id, () => postMove(id, index), () => {
      if (moveCount === version) edit((current) => voltarOrdem(current, before));
    });
  }

  /** O recado como está no cache agora (antes de a tela renderizar de novo). */
  const current = (id: number) => notesNow().find((note) => note.id === id);

  /** Desfazer: o servidor devolve o recado igual (posição, tamanho, cor, camada) e ele volta para a tela. */
  async function restore(id: number): Promise<RestoreResult> {
    try {
      const note = await queue.enqueue(() => restoreNote(id));
      edit((notes) => [...notes.filter((found) => found.id !== id), note].sort(byPosition));
      return { ok: true };
    } catch (error) {
      const rejected = error instanceof RejectedError;
      return { ok: false, expired: rejected, message: `Não foi possível desfazer a exclusão. ${rejected ? error.message : 'Tente novamente.'}` };
    }
  }

  return { keyOf, current, addDraft, discardDraft, createNote, saveText, changeColor, reshape, moveNote, removeNote, restore };
}
