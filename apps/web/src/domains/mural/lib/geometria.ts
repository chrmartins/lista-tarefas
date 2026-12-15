import type { CSSProperties } from 'react';
import {
  MAX_NOTE_HEIGHT, MAX_NOTE_WIDTH, MAX_NOTE_X, MAX_NOTE_Y, MIN_NOTE_HEIGHT, MIN_NOTE_WIDTH, MIN_NOTE_X, MIN_NOTE_Y, type Note,
} from '@lista-tarefas/contracts';

/** Altura mínima do mural e a folga abaixo do recado mais baixo, em rem. */
export const MIN_MURAL_HEIGHT = 40;
export const MURAL_BOTTOM_GAP = 6;
/** Inclinação máxima do papel, para cada lado, em graus. */
export const MAX_ROTATION = 2;

/**
 * Inclinação do recado, de −2° a 2°, calculada do `id` (não é gravada): o mesmo recado fica sempre com a mesma
 * inclinação, em qualquer aparelho. Um hash multiplicativo espalha ids vizinhos.
 */
export function rotacao(id: number): number {
  const hash = Math.imul(id, 2654435761) >>> 0;
  const passos = MAX_ROTATION * 100;
  return ((hash % (2 * passos + 1)) - passos) / 100;
}

/**
 * O `x` desenhado, em rem: o salvo, ou encostado na borda direita quando o mural (largura em rem) é mais estreito
 * que a posição salva. Nada é gravado: o salvo só muda quando a pessoa mexe no recado. Sem a largura medida, usa o salvo.
 */
export function xExibido(x: number, width: number, larguraDoMural: number | null): number {
  if (larguraDoMural === null) return x;
  return Math.max(0, Math.min(x, larguraDoMural - width));
}

/** Altura do mural em rem: 40rem, ou até o recado mais baixo mais 6rem. */
export function alturaDoMural(notes: ReadonlyArray<Pick<Note, 'y' | 'height'>>): number {
  const fundo = notes.reduce((maior, note) => Math.max(maior, note.y + note.height + MURAL_BOTTOM_GAP), 0);
  return Math.max(MIN_MURAL_HEIGHT, fundo);
}

/** Posição, tamanho e inclinação por variáveis CSS (em rem) e a camada no `z-index`. */
export function estiloDoRecado(note: Pick<Note, 'id' | 'x' | 'y' | 'width' | 'height' | 'z'>, x: number): CSSProperties {
  return {
    '--note-x': `${x}rem`,
    '--note-y': `${note.y}rem`,
    '--note-w': `${note.width}rem`,
    '--note-h': `${note.height}rem`,
    '--note-rot': `${rotacao(note.id)}deg`,
    zIndex: note.z,
  } as CSSProperties;
}

/** Tamanho do recado novo, a margem do mural e a folga entre papéis, em rem. */
const NEW_NOTE_SIZE = 14;
const MURAL_MARGIN = 1.5;
const NOTE_GAP = 1;

/**
 * Onde colar o recado novo (14x14): o primeiro espaço livre, de 1rem em 1rem, da esquerda para a direita e de cima para
 * baixo, a partir de (1,5; 1,5), com 1rem de folga dos outros papéis e 1,5rem das bordas, dentro da largura e da altura
 * atuais do mural (o recado além da borda conta onde é desenhado). Sem espaço, 1,5rem abaixo do recado mais baixo.
 */
export function firstFreeSpot(notes: ReadonlyArray<Pick<Note, 'x' | 'y' | 'width' | 'height'>>, larguraDoMural: number): { x: number; y: number } {
  const papeis = notes.map((note) => ({ ...note, x: xExibido(note.x, note.width, larguraDoMural) }));
  const livre = (x: number, y: number) => papeis.every((n) => x >= n.x + n.width + NOTE_GAP || n.x >= x + NEW_NOTE_SIZE + NOTE_GAP
    || y >= n.y + n.height + NOTE_GAP || n.y >= y + NEW_NOTE_SIZE + NOTE_GAP);
  const ultimoX = Math.min(larguraDoMural - MURAL_MARGIN - NEW_NOTE_SIZE, MAX_NOTE_X);
  const ultimoY = alturaDoMural(notes) - MURAL_MARGIN - NEW_NOTE_SIZE;
  for (let y = MURAL_MARGIN; y <= ultimoY; y += 1) {
    for (let x = MURAL_MARGIN; x <= ultimoX; x += 1) {
      if (livre(x, y)) return { x, y };
    }
  }
  const fundo = notes.reduce((maior, note) => Math.max(maior, note.y + note.height), 0);
  return { x: MURAL_MARGIN, y: Math.min(notes.length === 0 ? MURAL_MARGIN : fundo + MURAL_MARGIN, MAX_NOTE_Y) };
}

/** Arredonda para baixo num passo (0,1 ou 0,5 rem), sem o erro de ponto flutuante empurrar um degrau abaixo. */
const piso = (valor: number, passo: number) => Math.floor(valor / passo + 1e-9) * passo;
const arredonda = (valor: number, passo: number) => Math.round(valor / passo) * passo;
const limita = (valor: number, minimo: number, maximo: number) => Math.min(Math.max(valor, minimo), Math.max(minimo, maximo));

/**
 * Posição durante o arrasto, em rem com uma casa: presa nas bordas esquerda, de cima e direita do mural (o recado inteiro
 * dentro dele); para baixo é livre até o limite da API (o mural cresce). Sem a largura medida, só os limites da API.
 */
export function clampPosition(x: number, y: number, width: number, larguraDoMural: number | null): { x: number; y: number } {
  const maxX = Math.min(MAX_NOTE_X, larguraDoMural === null ? MAX_NOTE_X : piso(larguraDoMural - width, 0.1));
  return {
    x: Number(limita(arredonda(x, 0.1), MIN_NOTE_X, maxX).toFixed(1)),
    y: Number(limita(arredonda(y, 0.1), MIN_NOTE_Y, MAX_NOTE_Y).toFixed(1)),
  };
}

/** Tamanho pela alça, em passos de 0,5rem: de 10x8 a 28x24, sem a largura passar da borda direita do mural. */
export function clampSize(x: number, width: number, height: number, larguraDoMural: number | null): { width: number; height: number } {
  const maxW = Math.min(MAX_NOTE_WIDTH, larguraDoMural === null ? MAX_NOTE_WIDTH : piso(larguraDoMural - x, 0.5));
  return {
    width: limita(arredonda(width, 0.5), MIN_NOTE_WIDTH, maxW),
    height: limita(arredonda(height, 0.5), MIN_NOTE_HEIGHT, MAX_NOTE_HEIGHT),
  };
}

/** Os tamanhos do ⋯, em rem. */
export const NOTE_PRESETS = [
  { name: 'Pequeno', width: 11, height: 11 },
  { name: 'Médio', width: 14, height: 14 },
  { name: 'Grande', width: 20, height: 18 },
] as const;
export type NotePreset = (typeof NOTE_PRESETS)[number];

/** Um tamanho do ⋯: se o recado passaria da borda direita, ele recua para a esquerda (nunca antes do 0). */
export function applyPreset(x: number, preset: Pick<NotePreset, 'width' | 'height'>, larguraDoMural: number | null): { x: number; width: number; height: number } {
  const recuado = larguraDoMural !== null && x + preset.width > larguraDoMural ? Math.max(0, piso(larguraDoMural - preset.width, 0.1)) : x;
  return { x: Number(recuado.toFixed(1)), width: preset.width, height: preset.height };
}
