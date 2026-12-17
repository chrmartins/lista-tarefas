import { z } from 'zod';

export const MAX_LANES = 10;
export const MAX_LANE_NAME_LENGTH = 50;
export const MAX_PROJECT_NAME_LENGTH = 50;
export const MAX_CARD_TITLE_LENGTH = 200;
export const MAX_CARD_DESCRIPTION_LENGTH = 50000;

export const INVALID_PROJECT_NAME_MESSAGE = 'name é obrigatório e deve ter de 1 a 50 caracteres';
export const PROJECT_NAME_TAKEN_MESSAGE = 'Já existe um projeto com esse nome';
export const PROJECT_NOT_FOUND_MESSAGE = 'Projeto não encontrado';
export const INVALID_LANE_NAME_MESSAGE = 'name é obrigatório e deve ter de 1 a 50 caracteres';
export const LANE_LIMIT_MESSAGE = 'o quadro aceita no máximo 10 raias';
export const LAST_LANE_MESSAGE = 'o quadro precisa ter ao menos uma raia';
export const INVALID_LANE_POSITION_MESSAGE = 'position deve ser um inteiro dentro das posições do quadro';
export const INVALID_LANE_ID_MESSAGE = 'id deve ser um inteiro positivo';
export const INVALID_MOVE_CARDS_TO_MESSAGE = 'moveCardsTo deve ser um inteiro positivo, de outra raia';
export const INVALID_CARD_TITLE_MESSAGE = 'title é obrigatório e deve ter de 1 a 200 caracteres';
export const INVALID_CARD_DESCRIPTION_MESSAGE = 'description deve ser texto de até 50.000 caracteres';
export const INVALID_CARD_UPDATE_MESSAGE = 'informe title e/ou description; para mover o cartão use a rota de movimento';
export const INVALID_CARD_MOVE_MESSAGE = 'laneId deve ser um inteiro positivo e position um inteiro dentro das posições da raia';
export const laneHasCardsMessage = (count: number): string =>
  `a raia tem ${count} ${count === 1 ? 'cartão' : 'cartões'}: escolha outra raia para movê-los`;

// O PostgreSQL recusa o caractere NUL (\u0000) em texto.
const hasNoNul = (value: string) => !value.includes('\u0000');

const laneNameSchema = z.string().trim().min(1).max(MAX_LANE_NAME_LENGTH).refine(hasNoNul);
const positiveIntSchema = z.coerce.number().int().positive();

const projectNameSchema = z.string().trim().min(1).max(MAX_PROJECT_NAME_LENGTH).refine(hasNoNul);

export const createProjectSchema = z.object({ name: projectNameSchema });
export const renameProjectSchema = z.object({ name: projectNameSchema });
export const createLaneSchema = z.object({ name: laneNameSchema });
export const renameLaneSchema = z.object({ name: laneNameSchema });
export const moveLaneSchema = z.object({ position: z.number().int().min(0) });
export const deleteLaneQuerySchema = z.object({ moveCardsTo: positiveIntSchema.optional() });

const cardTitleSchema = z.string().trim().min(1).max(MAX_CARD_TITLE_LENGTH).refine(hasNoNul);
const cardDescriptionSchema = z.string().trim().max(MAX_CARD_DESCRIPTION_LENGTH).refine(hasNoNul);

export const createCardSchema = z.object({
  title: cardTitleSchema,
  description: cardDescriptionSchema.transform((value) => (value === '' ? undefined : value)).optional(),
});
export const updateCardSchema = z.strictObject({
  title: cardTitleSchema,
  description: cardDescriptionSchema,
}).partial().refine((value) => value.title !== undefined || value.description !== undefined);
export const moveCardSchema = z.object({
  laneId: z.number().int().positive(),
  position: z.number().int().min(0),
});

export interface KanbanCard {
  id: number;
  title: string;
  /** Texto livre; a chave não existe quando não há descrição. */
  description?: string;
  /** Data de criação em ISO 8601. */
  createdAt: string;
}

/** Cartão como as rotas de cartão respondem (o `GET /api/kanban` já traz a raia). */
export interface KanbanCardSummary {
  id: number;
  laneId: number;
  title: string;
  description?: string;
}

export interface KanbanLane {
  id: number;
  name: string;
  cards: KanbanCard[];
}

/** Um projeto (quadro) como a lista de projetos o mostra. */
export interface KanbanProject {
  id: number;
  name: string;
  laneCount: number;
  cardCount: number;
}

export interface KanbanBoard {
  lanes: KanbanLane[];
}

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type RenameProjectInput = z.infer<typeof renameProjectSchema>;
export type CreateLaneInput = z.infer<typeof createLaneSchema>;
export type RenameLaneInput = z.infer<typeof renameLaneSchema>;
export type MoveLaneInput = z.infer<typeof moveLaneSchema>;
export type DeleteLaneQuery = z.infer<typeof deleteLaneQuerySchema>;
export type CreateCardInput = z.infer<typeof createCardSchema>;
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
export type MoveCardInput = z.infer<typeof moveCardSchema>;
