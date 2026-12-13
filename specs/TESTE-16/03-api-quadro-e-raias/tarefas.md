## Mapa
- Tocar: `packages/contracts/src/kanban.ts` (+ `kanban.test.ts`) e `index.ts`; `apps/api/prisma/schema.prisma` e `migrations/<data>_kanban/`; `apps/api/src/kanban/{kanban.module,kanban.controller,kanban.service}.ts`; `apps/api/src/app.module.ts`; `apps/api/scripts/test-db.mjs` e `test-db.d.mts` (`truncateTodos` → esvaziar também `Card`, `Lane`, `Board`); `apps/api/test/support/db.ts`; `apps/api/test/kanban.e2e-spec.ts` (novo); `apps/api/test/migracoes.e2e-spec.ts`.
- Exemplo: `apps/api/src/todos/{todos.module,todos.controller,todos.service}.ts` (id, mensagens, `$transaction` com `RepeatableRead` no `search`), `packages/contracts/src/todo.ts` (zod, `hasNoNul`, mensagens), `apps/api/test/todos.e2e-spec.ts` (módulo de teste por caso, `resetTodos`), `apps/api/test/migracoes.e2e-spec.ts` (banco temporário `_test`).
- Skills: `migracao-prisma`, `api-nest`, `contratos-typescript`, `testes`.
- Testes atuais: `todos.e2e-spec.ts`, `persistencia.e2e-spec.ts`, `banco-indisponivel.e2e-spec.ts`, `migracoes.e2e-spec.ts` (`resetTodos` não pode esvaziar o Kanban a menos que a ajuda nova o faça; confira que nada quebra).
- Rode `pnpm db:up` antes. Depois da migração: `prisma generate` e `prisma migrate deploy` no banco de desenvolvimento.
- Focados: `pnpm --filter @lista-tarefas/api exec vitest run test/kanban.e2e-spec.ts test/migracoes.e2e-spec.ts`; `pnpm --filter @lista-tarefas/contracts test`.

## 1. Contratos

- [x] 1.1 `contracts/kanban.ts`: tipos, constantes (`MAX_LANES`, `MAX_LANE_NAME_LENGTH`, mensagens) e esquemas de raia (nome aparado, sem NUL, 1 a 50; `position` inteiro ≥ 0); exportar por `index.ts`
- [x] 1.2 Teste do CA-3 (unitário): `contracts/kanban.test.ts` aceita e recusa os nomes do critério (vazio, espaços, 51, número, NUL, aparado) — falhou sem a mudança

## 2. Banco

- [x] 2.1 Teste do CA-12: em `migracoes.e2e-spec.ts`, banco temporário com migrações anteriores + linha em `Todo`, aplica a nova, `Todo` igual; e `migrate diff --exit-code` sai 0 — falhou sem a mudança (com o teste escrito antes da migração)
- [x] 2.2 Modelos `Board`, `Lane`, `Card` no `schema.prisma`, migração `kanban`, `prisma generate`, conferir o SQL (só tabelas novas) e `migrate deploy` no banco de desenvolvimento (NÃO aplicado: o desenvolvedor aplica; provado nos bancos de teste)
- [x] 2.3 `test-db.mjs`/`db.ts`: `truncateKanban` e chamada no preparo do `e2e` e em um `resetKanban()` para os testes da API (nunca em banco que não termine em `_test`/`_e2e`)

## 3. Módulo Nest

- [x] 3.1 `KanbanModule`, controller e service com `GET /api/kanban` que cria o quadro idempotente (CA-1) e `POST /lanes`
- [x] 3.2 Teste do CA-1: HTTP, banco vazio: três raias na ordem; segunda chamada e duas chamadas simultâneas (`Promise.all`) dão o mesmo quadro único — falhou sem a mudança
- [x] 3.3 Teste do CA-2 e do CA-3: criar válida (aparada, fim, 201) e inválidas (400, nada criado) — falhou sem a mudança, em cada uma das duas regras (aparar e recusar)
- [x] 3.4 Teste do CA-4: 10 raias, a 11ª dá 409 e continua 10 — falhou sem a mudança
- [x] 3.5 `PATCH /lanes/:id` e teste do CA-5 (renomear válido, inválido 400) — falhou sem a mudança
- [x] 3.6 Teste do CA-6: 404 para id inexistente e acima do máximo em PATCH, move e DELETE; 400 para id não inteiro positivo — falhou sem a mudança
- [x] 3.7 `POST /lanes/:id/move` numa transação com trava, e teste do CA-7 (esquerda, direita, mesma, fim; fora do intervalo 400) — falhou sem a mudança
- [x] 3.8 Teste do CA-8: 20 movimentos em `Promise.all` e depois dois em sequência — posições 0 a n-1 sem repetição, e a ordem do último no segundo caso — falhou sem a mudança (sem a trava, desfazendo-a)
- [x] 3.9 `DELETE /lanes/:id` com `moveCardsTo`, e testes do CA-9 (vazia), do CA-10 (com cartões: 409, mover para outra, 404, 400) e do CA-11 (última raia) — falhou sem a mudança; o preparo cria cartões direto pelo Prisma (a rota de cartão só vem na 04)
- [x] 3.10 Rodar a suíte da API inteira: `todos` e `persistencia` continuam passando (a esvaziada do Kanban não os afeta)

## Lembrete ao orquestrador

- O desenvolvedor aplica a migração no banco de desenvolvimento (`pnpm db:migrate`/`migrate deploy`) quando a spec terminar: avisar no resumo final desta spec.
