import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  createProjectSchema, renameProjectSchema,
  INVALID_PROJECT_NAME_MESSAGE, PROJECT_NAME_TAKEN_MESSAGE, PROJECT_NOT_FOUND_MESSAGE,
  type KanbanProject,
} from '@lista-tarefas/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { DEFAULT_LANES, KanbanService, MAX_DATABASE_ID, parseId, type Tx } from './kanban.service.js';

/** Projetos do Kanban: cada `Board` é um projeto de uma conta, com nome único nela sem diferenciar maiúsculas. */
@Injectable()
export class ProjetosService {
  constructor(private readonly prisma: PrismaService, private readonly kanban: KanbanService) {}

  async listProjects(userId: number): Promise<KanbanProject[]> {
    return this.prisma.$transaction(async (tx) => {
      const boards = await tx.board.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, name: true, lanes: { select: { _count: { select: { cards: true } } } } },
      });
      return boards.map((board) => ({
        id: board.id,
        name: board.name,
        laneCount: board.lanes.length,
        cardCount: board.lanes.reduce((sum, lane) => sum + lane._count.cards, 0),
      }));
    });
  }

  async createProject(userId: number, body: unknown): Promise<KanbanProject> {
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(INVALID_PROJECT_NAME_MESSAGE);
    const { name } = parsed.data;
    return this.prisma.$transaction(async (tx) => {
      await this.kanban.lock(tx);
      await this.assertNameFree(tx, userId, name);
      const board = await tx.board.create({
        data: { name, userId, lanes: { create: DEFAULT_LANES.map((laneName, position) => ({ name: laneName, position })) } },
        select: { id: true, name: true },
      });
      return { id: board.id, name: board.name, laneCount: DEFAULT_LANES.length, cardCount: 0 };
    });
  }

  async renameProject(userId: number, rawId: string, body: unknown): Promise<KanbanProject> {
    const id = parseId(rawId);
    const parsed = renameProjectSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(INVALID_PROJECT_NAME_MESSAGE);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE);
    const { name } = parsed.data;
    return this.prisma.$transaction(async (tx) => {
      await this.kanban.lock(tx);
      if (!(await tx.board.findFirst({ where: { id, userId }, select: { id: true } }))) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE);
      await this.assertNameFree(tx, userId, name, id);
      const board = await tx.board.update({
        where: { id },
        data: { name },
        select: { id: true, name: true, lanes: { select: { _count: { select: { cards: true } } } } },
      });
      return {
        id: board.id,
        name: board.name,
        laneCount: board.lanes.length,
        cardCount: board.lanes.reduce((sum, lane) => sum + lane._count.cards, 0),
      };
    });
  }

  async deleteProject(userId: number, rawId: string): Promise<void> {
    const id = parseId(rawId);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE);
    await this.prisma.$transaction(async (tx) => {
      await this.kanban.lock(tx);
      if (!(await tx.board.findFirst({ where: { id, userId }, select: { id: true } }))) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE);
      // Card.lane é Restrict: cartões primeiro, depois raias e projeto.
      await tx.card.deleteMany({ where: { lane: { boardId: id } } });
      await tx.lane.deleteMany({ where: { boardId: id } });
      await tx.board.delete({ where: { id } });
    });
  }

  /** Nome único sem diferenciar maiúsculas; roda sob a trava consultiva, que serializa as escritas. */
  private async assertNameFree(tx: Tx, userId: number, name: string, exceptId?: number): Promise<void> {
    // `lower() =` e não `mode: 'insensitive'`: o Prisma o traduz em ILIKE, e `%` e `_` do nome virariam curinga.
    const taken = await tx.$queryRaw<{ id: number }[]>`
      SELECT "id" FROM "Board" WHERE "userId" = ${userId} AND lower("name") = lower(${name}) AND "id" IS DISTINCT FROM ${exceptId ?? null}::int LIMIT 1`;
    if (taken.length > 0) throw new ConflictException(PROJECT_NAME_TAKEN_MESSAGE);
  }
}
