import type { Prisma } from '../generated/prisma/client.js';

/** Chave da trava de transação que põe os cadastros em fila. */
const TRAVA_DO_CADASTRO = 20260004;

/**
 * Roda no começo da transação do cadastro e diz se esta é a primeira conta. A trava vale até o
 * fim da transação: dois primeiros cadastros ao mesmo tempo não se passam um pelo outro, e quem
 * herda é sempre a conta mais antiga.
 */
export async function ehPrimeiraConta(tx: Prisma.TransactionClient): Promise<boolean> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${TRAVA_DO_CADASTRO})`;
  return (await tx.user.findFirst({ select: { id: true } })) === null;
}

/** Entrega à conta o que é anterior às contas (inclusive o excluído). */
export async function herdarDadosSemDono(tx: Prisma.TransactionClient, userId: number): Promise<void> {
  await tx.todo.updateMany({ where: { userId: null }, data: { userId } });
  await tx.board.updateMany({ where: { userId: null }, data: { userId } });
  // SQL cru: o `updateMany` do Prisma mexeria no `updatedAt` dos recados, que só trocam de dono.
  await tx.$executeRaw`UPDATE "Note" SET "userId" = ${userId} WHERE "userId" IS NULL`;
}
