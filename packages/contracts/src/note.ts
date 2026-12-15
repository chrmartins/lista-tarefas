import { z } from 'zod';

/** Cores do papel dos recados, na ordem do menu. */
export const NOTE_COLORS = ['amarelo', 'rosa', 'menta', 'ceu', 'pessego'] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
export const DEFAULT_NOTE_COLOR: NoteColor = 'amarelo';

export const MAX_NOTE_TEXT_LENGTH = 280;
/** Limites de posição e tamanho, em rem. */
export const MIN_NOTE_WIDTH = 10;
export const MAX_NOTE_WIDTH = 28;
export const MIN_NOTE_HEIGHT = 8;
export const MAX_NOTE_HEIGHT = 24;
export const MIN_NOTE_X = 0;
export const MAX_NOTE_X = 100;
export const MIN_NOTE_Y = 0;
export const MAX_NOTE_Y = 1000;
export const DEFAULT_NOTE_WIDTH = 14;
export const DEFAULT_NOTE_HEIGHT = 14;

export const INVALID_NOTE_TEXT_MESSAGE = 'text é obrigatório e deve ter até 280 caracteres';
export const INVALID_NOTE_COLOR_MESSAGE = 'color deve ser amarelo, rosa, menta, ceu ou pessego';
export const INVALID_NOTE_WIDTH_MESSAGE = 'width deve ser um número de 10 a 28';
export const INVALID_NOTE_HEIGHT_MESSAGE = 'height deve ser um número de 8 a 24';
export const INVALID_NOTE_X_MESSAGE = 'x deve ser um número de 0 a 100';
export const INVALID_NOTE_Y_MESSAGE = 'y deve ser um número de 0 a 1000';
export const INVALID_NOTE_POSITION_MESSAGE = 'position deve ser um inteiro dentro das posições do mural';
export const INVALID_NOTE_UPDATE_MESSAGE = 'informe text, color, x, y, width, height e/ou front: true; camada e ordem são do servidor';
export const INVALID_NOTE_ID_MESSAGE = 'id deve ser um inteiro positivo';
export const NOTE_NOT_FOUND_MESSAGE = 'Recado não encontrado';
export const NOTE_NOT_DELETED_MESSAGE = 'O recado não está excluído.';
export const NOTE_RESTORE_EXPIRED_MESSAGE = 'O prazo para desfazer a exclusão acabou.';

/** Mensagem de cada campo do corpo; o que não está aqui usa a mensagem geral da rota. */
export const NOTE_FIELD_MESSAGES: Readonly<Record<string, string>> = {
  text: INVALID_NOTE_TEXT_MESSAGE,
  color: INVALID_NOTE_COLOR_MESSAGE,
  width: INVALID_NOTE_WIDTH_MESSAGE,
  height: INVALID_NOTE_HEIGHT_MESSAGE,
  x: INVALID_NOTE_X_MESSAGE,
  y: INVALID_NOTE_Y_MESSAGE,
  position: INVALID_NOTE_POSITION_MESSAGE,
};

// O PostgreSQL recusa o caractere NUL (\u0000) em texto.
const hasNoNul = (value: string) => !value.includes('\u0000');

// Vazio vale (o dono pediu): o recado pode ficar só com a cor.
const noteTextSchema = z.string().trim().max(MAX_NOTE_TEXT_LENGTH).refine(hasNoNul);
export const noteColorSchema = z.enum(NOTE_COLORS);
const widthSchema = z.number().min(MIN_NOTE_WIDTH).max(MAX_NOTE_WIDTH);
const heightSchema = z.number().min(MIN_NOTE_HEIGHT).max(MAX_NOTE_HEIGHT);
const xSchema = z.number().min(MIN_NOTE_X).max(MAX_NOTE_X);
const ySchema = z.number().min(MIN_NOTE_Y).max(MAX_NOTE_Y);
const positionSchema = z.number().int().min(0);

export const createNoteSchema = z.object({
  text: noteTextSchema,
  color: noteColorSchema.default(DEFAULT_NOTE_COLOR),
  x: xSchema,
  y: ySchema,
  width: widthSchema.default(DEFAULT_NOTE_WIDTH),
  height: heightSchema.default(DEFAULT_NOTE_HEIGHT),
  position: positionSchema.optional(),
});

/** Parcial e estrito: `z` e `position` são do servidor; `front: true` traz o recado para cima. */
export const updateNoteSchema = z.strictObject({
  text: noteTextSchema,
  color: noteColorSchema,
  x: xSchema,
  y: ySchema,
  width: widthSchema,
  height: heightSchema,
  front: z.literal(true),
}).partial().refine((value) => Object.keys(value).length > 0);

export const moveNoteSchema = z.object({ position: positionSchema });

export interface Note {
  id: number;
  text: string;
  color: NoteColor;
  /** Posição e tamanho em rem. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Camada: o maior fica por cima. */
  z: number;
  /** Ordem da grade do celular. */
  position: number;
  /** ISO 8601. */
  createdAt: string;
  updatedAt: string;
}

export type CreateNoteInput = z.input<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type MoveNoteInput = z.infer<typeof moveNoteSchema>;
