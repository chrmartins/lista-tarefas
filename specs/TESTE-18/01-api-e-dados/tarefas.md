## Mapa
- Tocar: `apps/api/prisma/schema.prisma` e a migração nova `migrations/<data>_mural/`, `packages/contracts/src/note.ts` (+ `note.test.ts`) e `index.ts`, `apps/api/src/notes/{notes.module,notes.controller,notes.service}.ts` (novos), `apps/api/src/app.module.ts`, `apps/api/scripts/test-db.mjs` e `test-db.d.mts` (`truncateNotes`), `apps/api/test/support/db.ts` (`resetNotes`), `apps/api/test/notes.e2e-spec.ts` (novo), `apps/api/test/migracoes.e2e-spec.ts`.
- Exemplo: `apps/api/src/kanban/kanban.service.ts` (`parseId`, `MAX_DATABASE_ID`, `lockedBoardId` com `pg_advisory_xact_lock`, renumerar só o que mudou), `packages/contracts/src/kanban.ts` (esquemas e mensagens), `apps/api/src/todos/todos.service.ts` (`remove`, `restore`, `purgeExpired`, `RESTORE_WINDOW_MS`), `apps/api/test/kanban-cartoes.e2e-spec.ts` (forma do teste HTTP).
- Testes atuais: `apps/api/test/migracoes.e2e-spec.ts` (o CA-12 do Kanban precisa aplicar as migrações posteriores antes do `migrate diff`, como o da `unaccent` na linha 112), `packages/contracts/src/kanban.test.ts`.
- Skills: `migracao-prisma`, `api-nest`, `contratos-typescript`.
- Focados: `POSTGRES_PORT=5433 pnpm --filter @lista-tarefas/api exec vitest run test/notes.e2e-spec.ts test/migracoes.e2e-spec.ts`; `pnpm --filter @lista-tarefas/contracts test`.

## 1. Contratos

- [x] 1.1 `note.ts`: `NOTE_COLORS`, `NoteColor`, `Note`, limites, `createNoteSchema`, `updateNoteSchema` (`strictObject`, parcial, ao menos uma chave, `front: z.literal(true)`), `moveNoteSchema`, mensagens; publicar no `index.ts`
- [x] 1.2 Teste do CA-3 e do CA-4 (unitário, `note.test.ts`): texto aparado de 1 a 280 e recusas (vazio, espaços, 281, NUL, não texto); cor fora da lista; largura, altura, `x` e `y` nas pontas e fora delas; número como texto e `null`; chaves `z`, `position` e desconhecidas no update — falhou sem a mudança

## 2. Banco

- [x] 2.1 Teste do CA-9: em `migracoes.e2e-spec.ts`, banco temporário com as migrações anteriores, uma tarefa e um quadro com cartão; aplicar a do mural; `Todo`, `Board`, `Lane`, `Card` iguais, só `Note` nova; `migrate diff` vazio (ver falhar antes de escrever o `migration.sql`) — falhou sem a mudança
- [x] 2.2 `schema.prisma` com `NoteColor` e `Note`; `prisma migrate dev --name mural`; conferir o SQL; `prisma generate`
- [x] 2.3 CA-12 do Kanban em `migracoes.e2e-spec.ts`: aplicar as migrações posteriores antes do `migrate diff` (só o preparo; registrar em "Decisões tomadas sem consulta")
- [x] 2.4 `truncateNotes` em `test-db.mjs` (+ `.d.mts`), chamado no preparo `e2e`; `resetNotes` em `test/support/db.ts`
- [x] 2.5 Aplicar no banco de desenvolvimento: `pnpm --filter @lista-tarefas/api exec prisma migrate deploy` (conferir com `prisma migrate status`)

## 3. Rotas

- [x] 3.1 `notes.service.ts`: listar, criar, atualizar, mover, excluir, restaurar e purgar, cada escrita na transação com a trava do mural
- [x] 3.2 `notes.controller.ts` e `notes.module.ts`; registrar no `AppModule`
- [x] 3.3 Teste do CA-1: `GET` com ativos e um excluído; ordem por `position` e `id`; campos; lista vazia — falhou sem a mudança
- [x] 3.4 Teste do CA-2: `POST` com padrões (cor, tamanho), `z` acima dos outros, `position` no fim e com `position: 0` (os outros descem) — falhou sem a mudança
- [x] 3.5 Teste do CA-3: `POST` e `PATCH` com cada texto inválido dão 400 com a mensagem e o banco não muda — falhou sem a mudança
- [x] 3.6 Teste do CA-4: `POST` e `PATCH` com cor, largura, altura, `x`, `y` inválidos e número como texto dão 400 com a mensagem do campo e o banco não muda — falhou sem a mudança
- [x] 3.7 Teste do CA-5: `PATCH` parcial; geometria e `front` sobem o `z`; texto e cor não; corpo vazio, `z`, `position`, `id` e chave desconhecida dão 400 — falhou sem a mudança
- [x] 3.8 Teste do CA-6: `move` para o início, o meio e o fim, posições gravadas 0..n-1; posições inválidas dão 400 — falhou sem a mudança
- [x] 3.9 Teste do CA-7: excluir, sumir do `GET`, restaurar com todos os campos iguais; 404 ao excluir de novo, 409 ao restaurar ativo, 410 depois do prazo (relógio falso ou `deletedAt` antigo gravado direto), purga na escrita seguinte — falhou sem a mudança
- [x] 3.10 Teste do CA-8: ids `abc`, `0`, `-1`, `1.5` dão 400 e ids inexistentes (inclusive `2147483648`) dão 404 em `PATCH`, `DELETE`, `move` e `restore` — falhou sem a mudança
- [x] 3.11 Teste do CA-10: cinco `POST` e cinco `PATCH { front: true }` em paralelo (`Promise.all`); `z` e `position` sem repetição — falhou sem a mudança

## 4. Ajuste: recado vazio fica salvo
- [x] 4.1 Teste do CA-3: feito junto com a spec 03 (tarefas 5.1 e 5.2); marcar quando o teste HTTP do CA-3 aceitar vazio e seguir recusando 281, NUL e não texto — falhou sem a mudança
