import { z } from 'zod';

export interface Todo {
  id: number;
  title: string;
  done: boolean;
  /** Data de criação em ISO 8601. */
  createdAt: string;
}

export const MAX_TITLE_LENGTH = 200;
export const INVALID_TITLE_MESSAGE = 'title é obrigatório e deve ter de 1 a 200 caracteres';

export const createTodoSchema = z.object({
  title: z.string().trim().min(1).max(MAX_TITLE_LENGTH),
});

export const updateTodoSchema = z.object({
  done: z.boolean(),
});

export type CreateTodoInput = z.infer<typeof createTodoSchema>;
export type UpdateTodoInput = z.infer<typeof updateTodoSchema>;
