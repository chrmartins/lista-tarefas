/**
 * Marcador dos testes de aceite escritos antes da implementação (issue #4).
 *
 * Enquanto `RUN_ACCEPTANCE` não for `1`, o bloco inteiro fica pulado (`describe.skipIf(!runAcceptance)`)
 * e não quebra o CI. Para rodá-los (e vê-los falhar até a #5 entrar):
 *
 *   pnpm --filter @lista-tarefas/api test:acceptance
 *
 * QUEM ENTREGAR A #5: troque `describe.skipIf(!runAcceptance)` por `describe` em
 * `test/todos.e2e-spec.ts` e apague este arquivo, no mesmo PR.
 */
export const runAcceptance = process.env.RUN_ACCEPTANCE === '1';
