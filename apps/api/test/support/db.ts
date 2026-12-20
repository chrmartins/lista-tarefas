import { truncateContas, truncateKanban, truncateNotes, truncateTodos } from '../../scripts/test-db.mjs';

/** Esvazia a tabela e volta o id para 1; recusa bancos que não sejam de teste. */
export async function resetTodos(): Promise<void> {
  await truncateTodos(process.env.DATABASE_URL ?? '');
}

/** Esvazia o Kanban e volta os ids para 1; recusa bancos que não sejam de teste. */
export async function resetKanban(): Promise<void> {
  await truncateKanban(process.env.DATABASE_URL ?? '');
}

/** Esvazia o mural e volta o id para 1; recusa bancos que não sejam de teste. */
export async function resetNotes(): Promise<void> {
  await truncateNotes(process.env.DATABASE_URL ?? '');
}

/** Esvazia contas e sessões; recusa bancos que não sejam de teste. */
export async function resetContas(): Promise<void> {
  await truncateContas(process.env.DATABASE_URL ?? '');
}
