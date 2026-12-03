import { z } from 'zod';

export interface Todo {
  id: number;
  title: string;
  done: boolean;
  /** Data de criação em ISO 8601. */
  createdAt: string;
  /** Data de calendário, sem fuso horário. */
  plannedDate: string;
  priority: TodoPriority;
}

export const MAX_TITLE_LENGTH = 200;
export const INVALID_TITLE_MESSAGE = 'title é obrigatório e deve ter de 1 a 200 caracteres';

export const plannedDateSchema = z.iso.date();
export const todoPrioritySchema = z.enum(['alta', 'media', 'baixa']);
export type TodoPriority = z.infer<typeof todoPrioritySchema>;

export const finalCreateTodoSchema = z.object({
  title: z.string().trim().min(1).max(MAX_TITLE_LENGTH),
  plannedDate: plannedDateSchema,
  priority: todoPrioritySchema.optional(),
});

export const createTodoSchema = finalCreateTodoSchema;

export const todoDateRangeSchema = z.object({
  from: plannedDateSchema,
  to: plannedDateSchema,
}).refine(({ from, to }) => from <= to);

export const updateTodoSchema = z.union([
  z.strictObject({ done: z.boolean() }),
  z.strictObject({ priority: todoPrioritySchema }),
]);

export type CreateTodoInput = z.infer<typeof createTodoSchema>;
export type FinalCreateTodoInput = z.infer<typeof finalCreateTodoSchema>;
export type TodoDateRange = z.infer<typeof todoDateRangeSchema>;
export type UpdateTodoInput = z.infer<typeof updateTodoSchema>;
