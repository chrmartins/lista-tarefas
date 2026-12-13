## Mapa
- Tocar: `packages/contracts/src/kanban.ts` (+ `kanban.test.ts`); `apps/api/src/kanban/kanban.controller.ts` e `kanban.service.ts` (a 03 criou; se o service passar de ~300 linhas, separe `kanban-cards.service.ts`); `apps/api/test/kanban.e2e-spec.ts` (ou `kanban-cartoes.e2e-spec.ts`).
- Exemplo: `apps/api/src/todos/todos.service.ts` (`update`, `remove`, mensagens, id), `packages/contracts/src/todo.ts` (`descriptionSchema`, `editTodoSchema` estrito com `''` removendo), e a trava e a renumeração da spec 03.
- Testes atuais: `apps/api/test/kanban.e2e-spec.ts` da 03 (reaproveitar o preparo), `todos.e2e-spec.ts`.
- Rode `pnpm db:up` antes. Sem migração nova (a tabela `Card` é da 03).
- Focados: `pnpm --filter @lista-tarefas/api exec vitest run test/kanban.e2e-spec.ts`; `pnpm --filter @lista-tarefas/contracts test`.

## 1. Contratos

- [x] 1.1 Esquemas de cartão em `contracts/kanban.ts`, reaproveitando `descriptionSchema` e as regras de título de `todo.ts` (exportar o que faltar sem mudar a tarefa), e exportar por `index.ts`
- [x] 1.2 Teste do CA-2 (unitário): `kanban.test.ts` aceita e recusa título e descrição nos limites (200/201, 50.000/50.001, NUL, aparado, vazio vira ausente) — falhou sem a mudança, em título e em descrição

## 2. Criar, editar e excluir

- [x] 2.1 `POST /lanes/:laneId/cards` no controller e no service (no fim da raia, posição = quantidade)
- [x] 2.2 Teste do CA-1: HTTP, criar com e sem descrição (aparada, vazia some), no fim, `GET` mostra — falhou sem a mudança
- [x] 2.3 Teste do CA-2: HTTP, corpos inválidos 400 sem criar, raia inexistente 404, id inválido 400 — falhou sem a mudança, em título e em descrição
- [x] 2.4 `PATCH /cards/:id` e teste do CA-3 (parcial, `''` remove, estrito, 404) — falhou sem a mudança
- [x] 2.5 `DELETE /cards/:id` renumerando a raia na transação, e teste do CA-4 — falhou sem a mudança

## 3. Mover

- [x] 3.1 `POST /cards/:id/move` numa transação com a trava do quadro; entre raias e dentro da mesma
- [x] 3.2 Teste do CA-5: reordenar na mesma raia (cima, baixo, mesma, fim), conferir `GET` e as posições lidas direto do banco — falhou sem a mudança
- [x] 3.3 Teste do CA-6: mover entre raias (início, meio, fim) e conferir as duas raias — falhou sem a mudança
- [x] 3.4 Teste do CA-7: movimentos inválidos (404, 400) não mudam nada — falhou sem a mudança, em cada um dos erros
- [x] 3.5 Teste do CA-8: 30 movimentos em `Promise.all` entre duas raias e dois em sequência do mesmo cartão — falhou sem a mudança (sem a trava)
- [x] 3.6 Teste do CA-9: apagar raia com `moveCardsTo` (spec 03) agora com cartões criados pela rota: ordem relativa e posições contíguas — falhou sem a mudança

## 4. Fechamento do módulo

- [x] 4.1 Rodar a suíte da API inteira e confirmar que `todos`, `persistencia` e `kanban` passam

- Nota: testes de cartão ficaram em `apps/api/test/kanban-cartoes.e2e-spec.ts`; a trava é `pg_advisory_xact_lock` (não `FOR UPDATE`).
