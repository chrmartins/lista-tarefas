# Tarefas: API e contrato da busca (TESTE-11 / 01)

## Mapa
- Tocar: `packages/contracts/src/todo.ts` (+ `index.ts` se precisar), `apps/api/prisma/migrations/<timestamp>_todo_search_unaccent/migration.sql` (nova), `apps/api/src/todos/todos.service.ts` (método `search`), `apps/api/src/todos/todos.controller.ts` (`@Get('search')`, antes de rotas com `:id`), `.github/skills/api-nest/SKILL.md`.
- Exemplo: validação de `from`/`to` em `findAll` (`safeParse` + 400); migração anterior `20261204223346_todo_deleted_at`; `$queryRaw` com `Prisma.sql` parametrizado (nunca interpolar `q`); `$transaction([...], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead })`.
- Testes atuais: `apps/api/test/todos.e2e-spec.ts` (bloco `GET /api/todos` e helpers de criação), `banco-indisponivel.e2e-spec.ts`, `migracoes.e2e-spec.ts` (CA-6 do TESTE-10 aplica as migrações uma a uma e roda `migrate diff`), `apps/api/src/todos/todos.service.spec.ts`, `packages/contracts/src/todo.test.ts`.
- Cuidados: o cliente Prisma é regerado por `pnpm exec prisma generate` em `apps/api` quando o schema muda (aqui não muda); os testes da API precisam do banco (`pnpm db:up`; porta ocupada: `POSTGRES_PORT=5433`); `GET /api/todos` não pode mudar; o teste `migracoes` precisa continuar passando com a migração nova.
- Focados: `pnpm --filter @lista-tarefas/contracts exec vitest run`; `pnpm --filter @lista-tarefas/api exec vitest run`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:api`.

## 1. Contrato

- [x] 1.1 `todo.ts`: `SEARCH_LIMIT`, `MAX_SEARCH_LENGTH`, `todoStatusSchema`/`TodoStatus`, as três mensagens de 400, `todoSearchQuerySchema`, `todoSearchResponseSchema` e `TodoSearchResponse`; publicar por `index.ts`
- [x] 1.2 Teste do CA-7: em `packages/contracts/src/todo.test.ts`, a query apara `q`, recusa vazio, 201 caracteres e NUL, aceita `status`/`priority` válidos ou ausentes, recusa os inválidos e ignora chaves desconhecidas; a resposta aceita `{ items, total }` e recusa `total` negativo ou fracionário e item inválido

## 2. Migração, service e rota

- [x] 2.1 Migração `todo_search_unaccent` com `CREATE EXTENSION IF NOT EXISTS unaccent;` (`pnpm db:migrate`, commitar); conferir que `prisma migrate diff` não acusa diferença
- [x] 2.2 `TodosService.search(query)`: valida por `todoSearchQuerySchema` (400 com a mensagem do primeiro parâmetro inválido: `q`, `status`, `priority`; valor repetido incluso), escapa `\`, `%` e `_`, e monta o `WHERE` parametrizado com `unaccent(lower(title))` e `unaccent(lower(coalesce(description, '')))` `LIKE`, `deletedAt IS NULL` e os filtros opcionais de `done` e `priority`
- [x] 2.3 Contagem total e página (`ORDER BY "plannedDate" DESC, id DESC LIMIT 50`) em `$transaction([...], { isolationLevel: RepeatableRead })`; devolve `{ items: rows.map(toTodo), total }`
- [x] 2.4 `@Get('search')` em `todos.controller.ts`, antes de qualquer rota com `:id`; `findAll` e o resto do controller não mudam
- [x] 2.5 `.github/skills/api-nest/SKILL.md`: nota da busca (rota, parâmetros, `{ items, total }`, `unaccent`, limite, ordem, transação)

## 3. Testes da API

- [x] 3.1 Teste do CA-1: em `todos.e2e-spec.ts`, tarefas com acentos/maiúsculas no título e na descrição, uma excluída; `q=acao`, `q=AÇÃO` e busca só na descrição acham as certas; `GET /api/todos` e `GET /api/todos?q=acao` ainda devolvem o array completo; PATCH, DELETE e restore por id continuam funcionando
- [x] 3.2 Teste do CA-2: `%`, `_`, `\` e espaços nas pontas tratados como texto literal
- [x] 3.3 Teste do CA-3: pendentes e concluídas de importâncias variadas; `status` sozinho, `priority` sozinho e os dois juntos, com o `total` só das filtradas
- [x] 3.4 Teste do CA-4: 53 correspondências (datas repetidas e distintas, parte delas fora por `priority`): 50 itens, ordem data decrescente com `id` decrescente, `total` conforme o filtro; poucas (total = tamanho) e nenhuma (`{ items: [], total: 0 }`)
- [x] 3.5 Teste do CA-5: 400 para `q` ausente, vazio, espaços, 201 caracteres e repetido; 400 para `status` e `priority` inválidos, vazios e repetidos, com a mensagem de cada um; 200 com 200 caracteres; `from`/`to`/desconhecidos ignorados; em `banco-indisponivel.e2e-spec.ts`, 503 com `q` válido e 400 com `q` inválido
- [x] 3.6 Teste do CA-6: em `migracoes.e2e-spec.ts`, banco migrado até a anterior com linhas, aplica a nova: linhas intactas, extensão `unaccent` em `pg_extension` e `migrate diff` sem diferença
- [x] 3.7 Teste do CA-8: em `todos.service.spec.ts`, com o Prisma simulado, a busca chama `$transaction` uma vez com as duas consultas e `isolationLevel: RepeatableRead`, e nenhuma consulta roda fora dela
