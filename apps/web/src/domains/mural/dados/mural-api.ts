import { NOTE_COLORS, type CreateNoteInput, type Note, type UpdateNoteInput } from '@lista-tarefas/contracts';
import { apiFetch } from '@/lib/api-fetch';

export const NOTES_URL = '/api/notes';
export const LOAD_ERROR = 'Não foi possível carregar o mural.';

/** A recusa do servidor (4xx) com o texto dele; o resto (rede, 5xx) usa a mensagem genérica. */
export class RejectedError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function isNote(value: unknown): value is Note {
  if (typeof value !== 'object' || value === null) return false;
  const note = value as Record<string, unknown>;
  return isNumber(note.id)
    && typeof note.text === 'string'
    && (NOTE_COLORS as readonly unknown[]).includes(note.color)
    && ['x', 'y', 'width', 'height', 'z', 'position'].every((key) => isNumber(note[key]));
}

/** Os recados ativos, na ordem da grade (`position`); corpo que não é uma lista de recados vira erro de carga. */
export async function fetchNotes(signal: AbortSignal): Promise<Note[]> {
  const response = await apiFetch(NOTES_URL, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(LOAD_ERROR);
  const body: unknown = await response.json().catch(() => null);
  if (!Array.isArray(body) || !body.every(isNote)) throw new Error(LOAD_ERROR);
  return body;
}

async function readMessage(response: Response, fallback: string): Promise<string> {
  if (response.status < 400 || response.status >= 500) return fallback;
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
    }
  } catch {
    // corpo ausente ou que não é JSON
  }
  return fallback;
}

const WRITE_ERROR = 'Tente novamente.';

/** 4xx vira `RejectedError` com o texto do servidor; o resto (5xx), um erro com a mensagem genérica. */
async function failure(response: Response): Promise<Error> {
  const message = await readMessage(response, WRITE_ERROR);
  return response.status < 500 ? new RejectedError(message, response.status) : new Error(message);
}

async function send(url: string, method: 'POST' | 'PATCH', body?: unknown): Promise<Note> {
  const response = await apiFetch(url, {
    method,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw await failure(response);
  const note: unknown = await response.json().catch(() => null);
  if (!isNote(note)) throw new Error(WRITE_ERROR);
  return note;
}

/** Cola o recado e devolve o que o servidor guardou (com o id, a camada e a ordem dele). */
export function postNote(input: CreateNoteInput): Promise<Note> {
  return send(NOTES_URL, 'POST', input);
}

/** Muda só os campos enviados (texto ou cor). */
export function patchNote(id: number, input: UpdateNoteInput): Promise<Note> {
  return send(`${NOTES_URL}/${id}`, 'PATCH', input);
}

/** Exclui o recado (o servidor guarda por 60 s para o Desfazer). */
export async function deleteNote(id: number): Promise<void> {
  const response = await apiFetch(`${NOTES_URL}/${id}`, { method: 'DELETE' });
  if (!response.ok) throw await failure(response);
}

/** Traz de volta o recado excluído, igual: posição, tamanho, cor e camada. */
export function restoreNote(id: number): Promise<Note> {
  return send(`${NOTES_URL}/${id}/restore`, 'POST');
}

/** Põe o recado na posição da grade (o servidor renumera os outros); a resposta, a lista nova, não é usada. */
export async function postMove(id: number, position: number): Promise<void> {
  const response = await apiFetch(`${NOTES_URL}/${id}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ position }),
  });
  if (!response.ok) throw await failure(response);
}
