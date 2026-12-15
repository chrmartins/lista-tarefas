import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { Note, NoteColor } from '@lista-tarefas/contracts';

export const nota = (id: number, text: string, color: NoteColor = 'amarelo', extra: Partial<Note> = {}): Note => ({
  id, text, color, x: 2 + (id - 1) * 16, y: 2, width: 14, height: 14, z: id, position: id - 1,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', ...extra,
});

const renumerar = (lista: Note[]) => lista.map((note, position) => ({ ...note, position }));

export type Escrita = { method: string; url: string; body: unknown };
/** Resposta sob medida para uma escrita; `undefined` deixa o servidor falso responder. */
export type Desvio = (escrita: Escrita) => Promise<Response> | undefined;

/**
 * Servidor falso do mural: GET devolve os recados guardados; POST cria (id 100, 101…, no fim ou na `position` pedida),
 * PATCH muda, POST …/move reordena e devolve a lista, DELETE guarda o recado para o restore. `writes` lista as escritas na ordem em que o `fetch` foi chamado.
 */
export function servidorDoMural(iniciais: Note[], desvio?: Desvio) {
  let notes = iniciais.map((note) => ({ ...note }));
  const excluidos = new Map<number, Note>();
  let nextId = 100;
  const writes: Escrita[] = [];
  let segurar = false;
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    if (method === 'GET') return segurar ? new Promise<Response>(() => {}) : Response.json(notes);
    const escrita = { method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) as unknown : undefined };
    writes.push(escrita);
    const desviada = desvio?.(escrita);
    if (desviada) return desviada;
    const id = Number(url.split('/')[3]);
    if (method === 'POST' && url === '/api/notes') {
      const body = escrita.body as Partial<Note>;
      const index = body.position ?? notes.length;
      const criado = { ...nota(nextId++, '', 'amarelo'), ...body, z: 50, position: index } as Note;
      notes = renumerar([...notes.slice(0, index), criado, ...notes.slice(index)]);
      return Response.json(notes[index], { status: 201 });
    }
    if (method === 'POST' && url.endsWith('/move')) {
      const { position } = escrita.body as { position: number };
      const movido = notes.find((note) => note.id === id)!;
      const resto = notes.filter((note) => note.id !== id);
      notes = renumerar([...resto.slice(0, position), movido, ...resto.slice(position)]);
      return Response.json(notes);
    }
    if (method === 'PATCH') {
      notes = notes.map((note) => (note.id === id ? { ...note, ...(escrita.body as Partial<Note>) } : note));
      return Response.json(notes.find((note) => note.id === id));
    }
    if (method === 'DELETE') {
      excluidos.set(id, notes.find((note) => note.id === id)!);
      notes = notes.filter((note) => note.id !== id);
      return new Response(null, { status: 204 });
    }
    if (method === 'POST' && url.endsWith('/restore')) {
      const volta = excluidos.get(id)!;
      notes = [...notes, volta].sort((a, b) => a.position - b.position);
      return Response.json(volta);
    }
    return new Response(null, { status: 500 });
  });
  vi.stubGlobal('fetch', fetchMock);
  /** Tira o recado do servidor (como se outra aba o tivesse excluído). */
  const remover = (id: number) => { notes = notes.filter((note) => note.id !== id); };
  /** Os próximos GET ficam pendentes (para ver a tela antes de a lista buscada de novo chegar). */
  const segurarGets = () => { segurar = true; };
  return { fetchMock, writes, remover, segurarGets, gets: () => fetchMock.mock.calls.filter(([, init]) => (init?.method ?? 'GET') === 'GET').length };
}

export const recado = (texto: string) => screen.getByRole('article', { name: texto });
export const textoDo = (texto: string) => screen.getByRole('button', { name: texto });
export const campo = () => screen.getByRole('textbox', { name: 'Texto do recado' }) as HTMLTextAreaElement;
export const barra = () => screen.getByRole('toolbar', { name: 'Edição do recado' });
export const novoRecado = () => screen.getByRole('button', { name: 'Novo recado' });

/** Uma resposta que só chega quando o teste mandar. */
export function adiada() {
  let soltar!: (response: Response) => void;
  const promessa = new Promise<Response>((resolve) => { soltar = resolve; });
  return { promessa, soltar };
}
