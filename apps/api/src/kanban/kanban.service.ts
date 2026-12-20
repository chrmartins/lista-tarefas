import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  createCardSchema, moveCardSchema, updateCardSchema,
  INVALID_CARD_DESCRIPTION_MESSAGE, INVALID_CARD_MOVE_MESSAGE, INVALID_CARD_TITLE_MESSAGE, INVALID_CARD_UPDATE_MESSAGE,
  createLaneSchema, deleteLaneQuerySchema, moveLaneSchema, renameLaneSchema, laneHasCardsMessage,
  INVALID_LANE_ID_MESSAGE, INVALID_LANE_NAME_MESSAGE, INVALID_LANE_POSITION_MESSAGE, INVALID_MOVE_CARDS_TO_MESSAGE,
  LANE_LIMIT_MESSAGE, LAST_LANE_MESSAGE, MAX_LANES,
  type KanbanBoard, type KanbanCardSummary,
  PROJECT_NOT_FOUND_MESSAGE,
} from '@lista-tarefas/contracts';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Maior valor do `Int` (4 bytes) do PostgreSQL: ids acima dele nunca existem. */
export const MAX_DATABASE_ID = 2147483647;
const LANE_NOT_FOUND = 'Raia não encontrada';
const CARD_NOT_FOUND = 'Cartão não encontrado';
export const DEFAULT_LANES = ['A fazer', 'Fazendo', 'Feito'];
/** Chave da trava consultiva que serializa toda escrita no quadro. */
export const BOARD_LOCK_KEY = 160001;

export interface LaneSummary {
  id: number;
  name: string;
}

interface CardRow {
  id: number;
  laneId: number;
  title: string;
  description: string | null;
}

function cardSummary(card: CardRow): KanbanCardSummary {
  return { id: card.id, laneId: card.laneId, title: card.title, ...(card.description ? { description: card.description } : {}) };
}

/** Mensagem do campo que o esquema recusou. */
function cardFieldMessage(path: PropertyKey | undefined): string {
  return path === 'description' ? INVALID_CARD_DESCRIPTION_MESSAGE : INVALID_CARD_TITLE_MESSAGE;
}

export type Tx = Prisma.TransactionClient;

export function parseId(raw: string, message = INVALID_LANE_ID_MESSAGE): number {
  if (!/^\d+$/.test(raw)) throw new BadRequestException(message);
  const id = Number(raw);
  if (id < 1) throw new BadRequestException(message);
  return id;
}

@Injectable()
export class KanbanService {
  constructor(private readonly prisma: PrismaService) {}

  async getBoardOf(userId: number, rawId: string): Promise<KanbanBoard> {
    const id = parseId(rawId);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      if (!(await tx.board.findFirst({ where: { id, userId }, select: { id: true } }))) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE);
      return this.readBoard(tx, id);
    });
  }

  async createLaneIn(userId: number, rawBoardId: string, body: unknown): Promise<LaneSummary> {
    const boardId = parseId(rawBoardId);
    const parsed = createLaneSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(INVALID_LANE_NAME_MESSAGE);
    if (boardId > MAX_DATABASE_ID) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      if (!(await tx.board.findFirst({ where: { id: boardId, userId }, select: { id: true } }))) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE);
      return this.addLane(tx, boardId, parsed.data.name);
    });
  }

  private async addLane(tx: Tx, boardId: number, name: string): Promise<LaneSummary> {
    const count = await tx.lane.count({ where: { boardId } });
    if (count >= MAX_LANES) throw new ConflictException(LANE_LIMIT_MESSAGE);
    const lane = await tx.lane.create({ data: { boardId, name, position: count } });
    return { id: lane.id, name: lane.name };
  }

  async renameLane(userId: number, rawId: string, body: unknown): Promise<LaneSummary> {
    const id = parseId(rawId);
    const parsed = renameLaneSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(INVALID_LANE_NAME_MESSAGE);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(LANE_NOT_FOUND);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const { count } = await tx.lane.updateMany({ where: { id, board: { userId } }, data: { name: parsed.data.name } });
      if (count === 0) throw new NotFoundException(LANE_NOT_FOUND);
      return { id, name: parsed.data.name };
    });
  }

  async moveLane(userId: number, rawId: string, body: unknown): Promise<KanbanBoard> {
    const id = parseId(rawId);
    const parsed = moveLaneSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(INVALID_LANE_POSITION_MESSAGE);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(LANE_NOT_FOUND);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const boardId = await this.boardOfLane(tx, userId, id);
      const lanes = await tx.lane.findMany({ where: { boardId }, orderBy: { position: 'asc' }, select: { id: true } });
      const from = lanes.findIndex((lane) => lane.id === id);
      if (parsed.data.position > lanes.length - 1) throw new BadRequestException(INVALID_LANE_POSITION_MESSAGE);
      const ids = lanes.map((lane) => lane.id);
      ids.splice(from, 1);
      ids.splice(parsed.data.position, 0, id);
      await this.renumberLanes(tx, ids);
      return this.readBoard(tx, boardId);
    });
  }

  async deleteLane(userId: number, rawId: string, query: unknown): Promise<void> {
    const id = parseId(rawId);
    const raw = (typeof query === 'object' && query !== null ? query : {}) as Record<string, unknown>;
    if (raw.moveCardsTo !== undefined && (typeof raw.moveCardsTo !== 'string' || !/^\d+$/.test(raw.moveCardsTo))) {
      throw new BadRequestException(INVALID_MOVE_CARDS_TO_MESSAGE);
    }
    const parsed = deleteLaneQuerySchema.safeParse(raw);
    if (!parsed.success) throw new BadRequestException(INVALID_MOVE_CARDS_TO_MESSAGE);
    const target = parsed.data.moveCardsTo;
    if (id > MAX_DATABASE_ID) throw new NotFoundException(LANE_NOT_FOUND);
    await this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const boardId = await this.boardOfLane(tx, userId, id);
      const lanes = await tx.lane.findMany({ where: { boardId }, orderBy: { position: 'asc' }, select: { id: true } });
      if (target !== undefined && target === id) throw new BadRequestException(INVALID_MOVE_CARDS_TO_MESSAGE);
      if (target !== undefined && !lanes.some((lane) => lane.id === target)) {
        // Raia de outro projeto da conta é recusada; a que não existe ou é de outra conta dá 404.
        if (target <= MAX_DATABASE_ID && (await this.ownedLane(tx, userId, target))) {
          throw new BadRequestException(INVALID_MOVE_CARDS_TO_MESSAGE);
        }
        throw new NotFoundException(LANE_NOT_FOUND);
      }
      if (lanes.length === 1) throw new ConflictException(LAST_LANE_MESSAGE);
      const cards = await tx.card.findMany({ where: { laneId: id }, orderBy: { position: 'asc' }, select: { id: true } });
      if (cards.length > 0) {
        if (target === undefined) throw new ConflictException(laneHasCardsMessage(cards.length));
        const base = await tx.card.count({ where: { laneId: target } });
        for (const [index, card] of cards.entries()) {
          await tx.card.update({ where: { id: card.id }, data: { laneId: target, position: base + index } });
        }
      }
      await tx.lane.delete({ where: { id } });
      await this.renumberLanes(tx, lanes.map((lane) => lane.id).filter((laneId) => laneId !== id));
    });
  }

  async createCard(userId: number, rawLaneId: string, body: unknown): Promise<KanbanCardSummary> {
    const laneId = parseId(rawLaneId);
    const parsed = createCardSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(cardFieldMessage(parsed.error.issues[0]?.path[0]));
    if (laneId > MAX_DATABASE_ID) throw new NotFoundException(LANE_NOT_FOUND);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      if (!(await this.ownedLane(tx, userId, laneId))) throw new NotFoundException(LANE_NOT_FOUND);
      const position = await tx.card.count({ where: { laneId } });
      const card = await tx.card.create({ data: { laneId, position, title: parsed.data.title, description: parsed.data.description ?? null } });
      return cardSummary(card);
    });
  }

  async updateCard(userId: number, rawId: string, body: unknown): Promise<KanbanCardSummary> {
    const id = parseId(rawId);
    const parsed = updateCardSchema.safeParse(body);
    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      throw new BadRequestException(field === 'title' || field === 'description' ? cardFieldMessage(field) : INVALID_CARD_UPDATE_MESSAGE);
    }
    if (id > MAX_DATABASE_ID) throw new NotFoundException(CARD_NOT_FOUND);
    const { title, description } = parsed.data;
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      if (!(await tx.card.findFirst({ where: { id, lane: { board: { userId } } }, select: { id: true } }))) throw new NotFoundException(CARD_NOT_FOUND);
      const card = await tx.card.update({
        where: { id },
        data: { ...(title !== undefined ? { title } : {}), ...(description !== undefined ? { description: description === '' ? null : description } : {}) },
      });
      return cardSummary(card);
    });
  }

  async deleteCard(userId: number, rawId: string): Promise<void> {
    const id = parseId(rawId);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(CARD_NOT_FOUND);
    await this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const card = await tx.card.findFirst({ where: { id, lane: { board: { userId } } }, select: { laneId: true } });
      if (!card) throw new NotFoundException(CARD_NOT_FOUND);
      await tx.card.delete({ where: { id } });
      await this.renumberCards(tx, card.laneId, await this.cardIds(tx, card.laneId));
    });
  }

  async moveCard(userId: number, rawId: string, body: unknown): Promise<KanbanCardSummary> {
    const id = parseId(rawId);
    const parsed = moveCardSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(INVALID_CARD_MOVE_MESSAGE);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(CARD_NOT_FOUND);
    const { laneId, position } = parsed.data;
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const card = await tx.card.findFirst({ where: { id, lane: { board: { userId } } }, select: { laneId: true, lane: { select: { boardId: true } } } });
      if (!card) throw new NotFoundException(CARD_NOT_FOUND);
      const lane = laneId > MAX_DATABASE_ID ? null : await this.ownedLane(tx, userId, laneId);
      if (!lane) throw new NotFoundException(LANE_NOT_FOUND);
      if (lane.boardId !== card.lane.boardId) throw new BadRequestException(INVALID_CARD_MOVE_MESSAGE);
      const target = (await this.cardIds(tx, laneId)).filter((cardId) => cardId !== id);
      if (position > target.length) throw new BadRequestException(INVALID_CARD_MOVE_MESSAGE);
      target.splice(position, 0, id);
      await this.renumberCards(tx, laneId, target);
      if (card.laneId !== laneId) await this.renumberCards(tx, card.laneId, await this.cardIds(tx, card.laneId));
      return cardSummary(await tx.card.findUniqueOrThrow({ where: { id } }));
    });
  }

  /** Trava as escritas dos projetos até o fim da transação. */
  async lock(tx: Tx): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOARD_LOCK_KEY})`;
  }

  /** A raia, só se o projeto dela for da conta: a de outra conta é como se não existisse. */
  private ownedLane(tx: Tx, userId: number, laneId: number) {
    return tx.lane.findFirst({ where: { id: laneId, board: { userId } }, select: { boardId: true } });
  }

  private async boardOfLane(tx: Tx, userId: number, laneId: number): Promise<number> {
    const lane = await this.ownedLane(tx, userId, laneId);
    if (!lane) throw new NotFoundException(LANE_NOT_FOUND);
    return lane.boardId;
  }

  /** Posições 0 a n-1 na ordem dada, só gravando o que mudou. */
  private async renumberLanes(tx: Tx, ids: number[]): Promise<void> {
    for (const [position, laneId] of ids.entries()) {
      await tx.lane.updateMany({ where: { id: laneId, NOT: { position } }, data: { position } });
    }
  }

  private async cardIds(tx: Tx, laneId: number): Promise<number[]> {
    const cards = await tx.card.findMany({ where: { laneId }, orderBy: [{ position: 'asc' }, { id: 'asc' }], select: { id: true } });
    return cards.map((card) => card.id);
  }

  /** Põe os cartões na raia, nas posições 0 a n-1 na ordem dada, só gravando o que mudou. */
  private async renumberCards(tx: Tx, laneId: number, ids: number[]): Promise<void> {
    for (const [position, cardId] of ids.entries()) {
      await tx.card.updateMany({ where: { id: cardId, NOT: { laneId, position } }, data: { laneId, position } });
    }
  }

  private async readBoard(tx: Tx, boardId: number): Promise<KanbanBoard> {
    const lanes = await tx.lane.findMany({
      where: { boardId },
      orderBy: { position: 'asc' },
      include: { cards: { orderBy: { position: 'asc' } } },
    });
    return {
      lanes: lanes.map((lane) => ({
        id: lane.id,
        name: lane.name,
        cards: lane.cards.map((card) => ({
          id: card.id,
          title: card.title,
          ...(card.description ? { description: card.description } : {}),
          createdAt: card.createdAt.toISOString(),
        })),
      })),
    };
  }
}
