import { prepareTestDatabase } from '../../scripts/test-db.mjs';

/** Cria `lista_tarefas_test` se faltar e aplica as migrações antes da suíte. */
export default async function setup(): Promise<void> {
  await prepareTestDatabase('test');
}
