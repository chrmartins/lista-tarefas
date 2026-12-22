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
  /** Texto livre; a chave não existe quando não há descrição. */
  description?: string;
}

export const MAX_TITLE_LENGTH = 200;
export const INVALID_TITLE_MESSAGE = 'title é obrigatório e deve ter de 1 a 200 caracteres';

export const MAX_DESCRIPTION_LENGTH = 50000;
export const INVALID_DESCRIPTION_MESSAGE = 'description deve ser texto de até 50.000 caracteres';

// O PostgreSQL recusa o caractere NUL (\u0000) em texto.
const hasNoNul = (value: string) => !value.includes('\u0000');

const titleSchema = z.string().trim().min(1).max(MAX_TITLE_LENGTH).refine(hasNoNul);
const trimmedDescriptionSchema = z.string().trim().max(MAX_DESCRIPTION_LENGTH).refine(hasNoNul);
/** Texto aparado de até 50.000 caracteres; vazio vira ausente. */
export const descriptionSchema = trimmedDescriptionSchema.transform((value) => (value === '' ? undefined : value));

export const plannedDateSchema = z.iso.date();
export const todoPrioritySchema = z.enum(['alta', 'media', 'baixa']);
export type TodoPriority = z.infer<typeof todoPrioritySchema>;

export const finalCreateTodoSchema = z.object({
  title: titleSchema,
  plannedDate: plannedDateSchema,
  priority: todoPrioritySchema.optional(),
  description: descriptionSchema.optional(),
});

export const createTodoSchema = finalCreateTodoSchema;

export const todoDateRangeSchema = z.object({
  from: plannedDateSchema,
  to: plannedDateSchema,
}).refine(({ from, to }) => from <= to);

export const EDIT_TODO_KEYS = ['title', 'plannedDate', 'priority', 'description'] as const;

// Na edição, descrição vazia é mantida como '' (o serviço a trata como remoção).
export const editTodoSchema = z.strictObject({
  title: titleSchema,
  plannedDate: plannedDateSchema,
  priority: todoPrioritySchema,
  description: trimmedDescriptionSchema,
}).partial().refine((value) => EDIT_TODO_KEYS.some((key) => value[key] !== undefined));

export const updateTodoSchema = z.union([
  z.strictObject({ done: z.boolean() }),
  editTodoSchema,
]);

export type CreateTodoInput = z.infer<typeof createTodoSchema>;
export type FinalCreateTodoInput = z.infer<typeof finalCreateTodoSchema>;
export type TodoDateRange = z.infer<typeof todoDateRangeSchema>;
export type UpdateTodoInput = z.infer<typeof updateTodoSchema>;

export const SEARCH_LIMIT = 50;
export const MAX_SEARCH_LENGTH = 200;
export const INVALID_SEARCH_MESSAGE = 'q deve ser um texto de 1 a 200 caracteres';
export const INVALID_STATUS_MESSAGE = 'status deve ser pendentes ou concluidas';
export const INVALID_PRIORITY_MESSAGE = 'priority deve ser alta, media ou baixa';

export const todoStatusSchema = z.enum(['pendentes', 'concluidas']);
export type TodoStatus = z.infer<typeof todoStatusSchema>;

export const todoSearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(MAX_SEARCH_LENGTH).refine(hasNoNul),
  status: todoStatusSchema.optional(),
  priority: todoPrioritySchema.optional(),
});
export type TodoSearchQuery = z.infer<typeof todoSearchQuerySchema>;

const todoSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  done: z.boolean(),
  createdAt: z.string(),
  plannedDate: plannedDateSchema,
  priority: todoPrioritySchema,
  description: z.string().optional(),
});

export const todoSearchResponseSchema = z.object({
  items: z.array(todoSchema),
  total: z.number().int().nonnegative(),
});
export type TodoSearchResponse = { items: Todo[]; total: number };

export const MAX_CLEAR_COMPLETED_IDS = 500;
export const INVALID_CLEAR_COMPLETED_MESSAGE = 'ids deve ser uma lista de 1 a 500 inteiros positivos';

/** Maior valor do `Int` do PostgreSQL: ids acima dele nunca existem. */
export const clearCompletedSchema = z.strictObject({
  ids: z.array(z.number().int().positive().max(2147483647)).min(1).max(MAX_CLEAR_COMPLETED_IDS),
});
export type ClearCompletedInput = z.infer<typeof clearCompletedSchema>;
export type ClearCompletedResponse = { removed: Todo[] };
