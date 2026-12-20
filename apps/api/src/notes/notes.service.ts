import { BadRequestException, ConflictException, GoneException, Injectable, NotFoundException } from '@nestjs/common';
import {
  createNoteSchema, moveNoteSchema, updateNoteSchema, NOTE_FIELD_MESSAGES,
  INVALID_NOTE_ID_MESSAGE, INVALID_NOTE_POSITION_MESSAGE, INVALID_NOTE_UPDATE_MESSAGE,
  NOTE_NOT_DELETED_MESSAGE, NOTE_NOT_FOUND_MESSAGE, NOTE_RESTORE_EXPIRED_MESSAGE,
  type Note,
} from '@lista-tarefas/contracts';
import type { Prisma, Note as NoteRow } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Maior valor do `Int` (4 bytes) do PostgreSQL: ids acima dele nunca existem. */
const MAX_DATABASE_ID = 2147483647;
/** Janela, em ms, em que um recado excluído ainda pode ser restaurado. */
export const NOTE_RESTORE_WINDOW_MS = 60_000;
/** Chave da trava consultiva do mural (diferente da do Kanban). */
const NOTES_LOCK_KEY = 180001;

type Tx = Prisma.TransactionClient;

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    text: row.text,
    color: row.color,
    x: row.x,
    y: row.y,
    width: row.width,
    height: row.height,
    z: row.z,
    position: row.position,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function parseId(raw: string): number {
  if (!/^\d+$/.test(raw)) throw new BadRequestException(INVALID_NOTE_ID_MESSAGE);
  const id = Number(raw);
  if (id < 1) throw new BadRequestException(INVALID_NOTE_ID_MESSAGE);
  return id;
}

/** Mensagem do primeiro campo recusado; sem campo conhecido, a mensagem geral da rota. */
function fieldMessage(issues: readonly { path: readonly PropertyKey[] }[], fallback: string): string {
  const field = issues[0]?.path[0];
  return (typeof field === 'string' && NOTE_FIELD_MESSAGES[field]) || fallback;
}

const ORDER = [{ position: 'asc' }, { id: 'asc' }] satisfies Prisma.NoteOrderByWithRelationInput[];

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: number): Promise<Note[]> {
    return (await this.prisma.note.findMany({ where: { userId, deletedAt: null }, orderBy: ORDER })).map(toNote);
  }

  async create(userId: number, body: unknown): Promise<Note> {
    const parsed = createNoteSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(fieldMessage(parsed.error.issues, INVALID_NOTE_UPDATE_MESSAGE));
    const { position, ...data } = parsed.data;
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const ids = await this.activeIds(tx, userId);
      const index = position ?? ids.length;
      if (index > ids.length) throw new BadRequestException(INVALID_NOTE_POSITION_MESSAGE);
      // Do service, não do relógio do banco (a VM do Docker pode divergir).
      const row = await tx.note.create({ data: { ...data, userId, z: (await this.maxZ(tx, userId)) + 1, position: index, createdAt: new Date() } });
      ids.splice(index, 0, row.id);
      await this.renumber(tx, ids);
      await this.purgeExpired(tx);
      return toNote(await tx.note.findUniqueOrThrow({ where: { id: row.id } }));
    });
  }

  async update(userId: number, rawId: string, body: unknown): Promise<Note> {
    const id = parseId(rawId);
    const parsed = updateNoteSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(fieldMessage(parsed.error.issues, INVALID_NOTE_UPDATE_MESSAGE));
    if (id > MAX_DATABASE_ID) throw new NotFoundException(NOTE_NOT_FOUND_MESSAGE);
    const { front, ...fields } = parsed.data;
    const raises = front === true || ['x', 'y', 'width', 'height'].some((key) => key in fields);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const current = await tx.note.findFirst({ where: { id, userId, deletedAt: null }, select: { z: true } });
      if (!current) throw new NotFoundException(NOTE_NOT_FOUND_MESSAGE);
      const data: Prisma.NoteUpdateInput = { ...fields };
      if (raises) {
        const top = await this.maxZ(tx, userId, id);
        if (current.z <= top) data.z = top + 1;
      }
      const row = await tx.note.update({ where: { id }, data });
      await this.purgeExpired(tx);
      return toNote(row);
    });
  }

  async move(userId: number, rawId: string, body: unknown): Promise<Note[]> {
    const id = parseId(rawId);
    const parsed = moveNoteSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(INVALID_NOTE_POSITION_MESSAGE);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(NOTE_NOT_FOUND_MESSAGE);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const ids = await this.activeIds(tx, userId);
      const from = ids.indexOf(id);
      if (from === -1) throw new NotFoundException(NOTE_NOT_FOUND_MESSAGE);
      if (parsed.data.position > ids.length - 1) throw new BadRequestException(INVALID_NOTE_POSITION_MESSAGE);
      ids.splice(from, 1);
      ids.splice(parsed.data.position, 0, id);
      await this.renumber(tx, ids);
      await this.purgeExpired(tx);
      return (await tx.note.findMany({ where: { userId, deletedAt: null }, orderBy: ORDER })).map(toNote);
    });
  }

  async remove(userId: number, rawId: string): Promise<void> {
    const id = parseId(rawId);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(NOTE_NOT_FOUND_MESSAGE);
    await this.prisma.$transaction(async (tx) => {
      await this.lock(tx);
      const { count } = await tx.note.updateMany({ where: { id, userId, deletedAt: null }, data: { deletedAt: new Date() } });
      if (count === 0) throw new NotFoundException(NOTE_NOT_FOUND_MESSAGE);
      await this.purgeExpired(tx);
    });
  }

  async restore(userId: number, rawId: string): Promise<Note> {
    const id = parseId(rawId);
    if (id > MAX_DATABASE_ID) throw new NotFoundException(NOTE_NOT_FOUND_MESSAGE);
    // O erro sai da transação como valor: lançar dentro dela desfaria a purga.
    const outcome = await this.prisma.$transaction(async (tx): Promise<NoteRow | 'missing' | 'active' | 'expired'> => {
      await this.lock(tx);
      const row = await tx.note.findFirst({ where: { id, userId } });
      const limit = new Date(Date.now() - NOTE_RESTORE_WINDOW_MS);
      const result = !row ? 'missing' : row.deletedAt === null ? 'active' : row.deletedAt < limit ? 'expired'
        : await tx.note.update({ where: { id }, data: { deletedAt: null } });
      await this.purgeExpired(tx);
      return result;
    });
    if (outcome === 'missing') throw new NotFoundException(NOTE_NOT_FOUND_MESSAGE);
    if (outcome === 'active') throw new ConflictException(NOTE_NOT_DELETED_MESSAGE);
    if (outcome === 'expired') throw new GoneException(NOTE_RESTORE_EXPIRED_MESSAGE);
    return toNote(outcome);
  }

  /** Serializa as escritas do mural até o fim da transação (`z` e `position` não se repetem). */
  private async lock(tx: Tx): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${NOTES_LOCK_KEY})`;
  }

  /** Maior camada entre os recados da conta (excluídos inclusive, para o restaurado não empatar), fora `exceptId`. */
  private async maxZ(tx: Tx, userId: number, exceptId?: number): Promise<number> {
    const { _max } = await tx.note.aggregate({ _max: { z: true }, where: { userId, ...(exceptId ? { id: { not: exceptId } } : {}) } });
    return _max.z ?? 0;
  }

  private async activeIds(tx: Tx, userId: number): Promise<number[]> {
    return (await tx.note.findMany({ where: { userId, deletedAt: null }, orderBy: ORDER, select: { id: true } })).map((row) => row.id);
  }

  /** Posições 0 a n-1 na ordem dada, só gravando o que mudou. */
  private async renumber(tx: Tx, ids: number[]): Promise<void> {
    for (const [position, id] of ids.entries()) {
      await tx.note.updateMany({ where: { id, NOT: { position } }, data: { position } });
    }
  }

  /** Apaga de vez os recados excluídos há mais que a janela (purga oportunista). */
  private async purgeExpired(tx: Tx): Promise<void> {
    await tx.note.deleteMany({ where: { deletedAt: { not: null, lt: new Date(Date.now() - NOTE_RESTORE_WINDOW_MS) } } });
  }
}
