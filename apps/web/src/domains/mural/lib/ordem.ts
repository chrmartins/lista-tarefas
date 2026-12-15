import type { Note } from '@lista-tarefas/contracts';

/** A ordem da grade: `position`, e o `id` no empate. */
export const byPosition = (a: Note, b: Note) => a.position - b.position || a.id - b.id;

/** Os recados na ordem da grade, com `position` de 0 em diante (o servidor renumera do mesmo jeito). */
const renumerar = (notes: Note[]) => notes.map((note, position) => (note.position === position ? note : { ...note, position }));

/**
 * Leva o recado para a posição `index` entre os recados salvos (a que vai no `move`), como o servidor faz: tira e põe
 * antes do recado salvo que ocupa essa posição sem ele. O rascunho (id negativo, que o servidor não conhece) fica onde está.
 */
export function moverNaOrdem(notes: Note[], id: number, index: number): Note[] {
  const sorted = [...notes].sort(byPosition);
  const moving = sorted.find((note) => note.id === id);
  if (!moving) return notes;
  const rest = sorted.filter((note) => note.id !== id);
  const anchor = rest.filter((note) => note.id > 0)[index];
  rest.splice(anchor ? rest.indexOf(anchor) : rest.length, 0, moving);
  return renumerar(rest);
}

/** Volta à ordem de `ids` (os que não estão nela vão para o fim, na ordem atual). */
export function voltarOrdem(notes: Note[], ids: number[]): Note[] {
  const lugar = (note: Note) => {
    const at = ids.indexOf(note.id);
    return at === -1 ? ids.length : at;
  };
  return renumerar([...notes].sort((a, b) => lugar(a) - lugar(b) || byPosition(a, b)));
}

/** O recado na grade: o índice entre os salvos e quantos são (para "Subir" e "Descer" nas pontas). */
export function lugarNaGrade(notes: Note[], id: number): { index: number; count: number } {
  const saved = [...notes].sort(byPosition).filter((note) => note.id > 0);
  return { index: saved.findIndex((note) => note.id === id), count: saved.length };
}
