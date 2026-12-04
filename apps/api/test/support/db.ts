import { truncateTodos } from '../../scripts/test-db.mjs';

/** Esvazia a tabela e volta o id para 1; recusa bancos que não sejam de teste. */
export async function resetTodos(): Promise<void> {
  await truncateTodos(process.env.DATABASE_URL ?? '');
}
