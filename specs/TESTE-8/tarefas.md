# Tarefas — persistir as tarefas num PostgreSQL com Prisma

## Mapa
- Tocar: `docker-compose.yml`, `.env.example`, `package.json` (scripts `db:*` e `test:e2e*`/`test:qa`/`test:telas`), `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.github/workflows/ci.yml`, `apps/api/package.json`, `apps/api/prisma/` e `prisma.config.ts`, `apps/api/scripts/`, `apps/api/src/prisma/` (novo), `apps/api/src/{app.module,configure-app,main}.ts`, `apps/api/src/todos/*`, `apps/api/src/health/*`, `apps/api/vitest.config.ts`, `apps/api/test/*`, `apps/e2e/playwright.config.ts` e `package.json`, `packages/contracts/src/todo.ts`, `AGENTS.md`, `README.md`, `.github/skills/{api-nest,testes}/SKILL.md`
- Exemplo: `configureApp` (`apps/api/src/configure-app.ts`) já é compartilhado entre `main.ts` e os testes: registre o filtro 503 ali; o padrão de módulo é `apps/api/src/todos/todos.module.ts`
- Testes atuais: `apps/api/src/todos/todos.service.spec.ts`, `apps/api/src/health/health.controller.spec.ts`, `apps/api/test/todos.e2e-spec.ts`, `apps/api/test/health.e2e-spec.ts`, `packages/contracts/src/todo.test.ts`, web `apps/web/src/features/**` (não mudam), e2e `apps/e2e/tests/*.spec.ts` (não mudam)
- Cuidado: o service hoje é síncrono; ao virar `async`, só o preparo e o `await` mudam nos testes, nunca as expectativas. Gerar o cliente Prisma antes de tipos/lint/build/testes. Ler o `.env`: proibido; só `.env.example`. Com 3000/3001 ocupadas, use `WEB_PORT=3100 API_PORT=3101`. Não matar processos.
- Pré-requisito: Docker rodando (`docker info`). Parado: parar e avisar o desenvolvedor.
- Focados: `pnpm --filter @lista-tarefas/api exec vitest run` (precisa do banco no ar: `pnpm db:up`); `pnpm --filter @lista-tarefas/contracts test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`

## 1. Banco local

- [x] 1.1 Conferir `docker info` e a porta (`lsof -nP -iTCP:5432 -sTCP:LISTEN`); daemon parado: parar e avisar
- [x] 1.2 Criar `docker-compose.yml` (postgres:16, volume nomeado, healthcheck `pg_isready`, `${POSTGRES_PORT:-5432}:5432`, usuário/senha/banco de desenvolvimento por variável com padrão local) e `.env.example` (`DATABASE_URL`, `POSTGRES_PORT`)
- [x] 1.3 Scripts na raiz: `db:up` (`docker compose up -d --wait`), `db:down`, `db:migrate`, `db:reset` (recria só o banco de desenvolvimento), `db:test:prepare`; confirmar que o `.gitignore` cobre `.env` e que `src/generated/` do Prisma está ignorado

## 2. Prisma

- [x] 2.1 Adicionar `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg` (e `@types/pg`) em `apps/api` com versões exatas; `onlyBuiltDependencies` no `pnpm-workspace.yaml`; `pnpm install`
- [x] 2.2 Escrever `prisma/schema.prisma` (modelo `Todo`, enum `Priority`, tipos `@db`, `@@index([plannedDate])`) e `prisma.config.ts` lendo `DATABASE_URL` do ambiente
- [x] 2.3 Gerar e commitar a migração inicial (`prisma migrate dev --name init` contra o banco de desenvolvimento, com `pnpm db:up` no ar)
- [x] 2.4 Script `generate` na API (`prisma generate`), `postinstall`, tarefa do Turbo antes de build/lint/typecheck/test com `outputs`, `src/generated` fora do oxlint; conferir `pnpm typecheck` e `pnpm build` com cliente gerado do zero
- [x] 2.5 Criar `src/prisma/prisma.module.ts` e `prisma.service.ts` (conecta no início sem derrubar a API se falhar, desconecta no encerramento, falha logo sem `DATABASE_URL` com a mensagem do CA-12) e importar no `AppModule`

## 3. Service e controller

- [x] 3.1 Em `contracts`: `refine` sem NUL nos esquemas de título e descrição, com as mesmas mensagens (CA-10)
- [x] 3.2 `TodosService.findAll` e `create` com Prisma: `orderBy id asc`, datas em UTC, `gte`/`lte`, `createdAt` do service, `description` vazia ausente
- [x] 3.3 `TodosService.update` com Prisma: id > 2147483647 vira 404, `update` só com os campos enviados, `P2025` vira 404, `description` vazia grava `null`
- [x] 3.4 Controller com `Promise<Todo>`; filtro de exceções 503 (`Banco de dados indisponível`) registrado em `configureApp`
- [x] 3.5 `HealthController` consulta o banco (`SELECT 1`): `200 {status:'ok'}` ou `503 { status: 'error', database: 'unavailable' }`

## 4. Infra de teste

- [x] 4.1 Script `apps/api/scripts/` `db:test:prepare <test|e2e>` (cria o banco, `migrate deploy`, trunca no `e2e`, recusa nome de banco que não termine em `_test`/`_e2e`, mensagem "rode `pnpm db:up`" se inacessível)
- [x] 4.2 `vitest.config.ts`: `globalSetup` que prepara `lista_tarefas_test`, `fileParallelism: false` e `DATABASE_URL` de teste no ambiente dos testes; helper de limpeza (`TRUNCATE "Todo" RESTART IDENTITY`) usado em `beforeEach`
- [x] 4.3 Adaptar `todos.e2e-spec.ts`, `health.e2e-spec.ts`, `todos.service.spec.ts` e `health.controller.spec.ts`: banco de teste, limpeza no `beforeEach`, `await`; **nenhuma expectativa alterada**; registrar em "Decisões tomadas sem consulta" cada mudança de preparo
- [x] 4.4 Teste do CA-1, CA-2, CA-3 e CA-4: rodar `todos.e2e-spec.ts`, `health.e2e-spec.ts`, `todos.service.spec.ts` e `health.controller.spec.ts` contra o banco de teste, todos verdes
- [x] 4.5 `playwright.config.ts`: `DATABASE_URL` do `lista_tarefas_e2e` no `env` do webServer da API; scripts `test:e2e*`, `test:qa`, `test:telas` e `test` do pacote e2e chamam `db:test:prepare e2e` antes; atualizar o comentário sobre dados em memória

## 5. Testes novos

- [x] 5.1 Teste do CA-6: `persistencia.e2e-spec.ts` › cria (com descrição), fecha o app, nova instância no mesmo banco lista a tarefa idêntica e a próxima recebe o id seguinte
- [x] 5.2 Teste do CA-9: `persistencia.e2e-spec.ts` › para cada fuso (`process.env.TZ` = `America/Los_Angeles`, `Pacific/Kiritimati`) cria/lista/filtra as três datas e confere `plannedDate` e `createdAt`
- [x] 5.3 Teste do CA-10: `persistencia.e2e-spec.ts` › PATCH em `2147483648` dá 404; NUL em título/descrição (POST e PATCH) dá 400; `todo.test.ts` em `contracts` cobre o `refine`
- [x] 5.4 Teste do CA-7: `banco-indisponivel.e2e-spec.ts` › app sobre `DATABASE_URL` sem banco: GET/POST/PATCH dão 503 com a mensagem, a próxima requisição também responde, entrada inválida dá 400
- [x] 5.5 Teste do CA-8: `banco-indisponivel.e2e-spec.ts` › `/api/health` dá 503 com `{ status: 'error', database: 'unavailable' }` sem banco e o `health.e2e-spec.ts` mantém `200 { status: 'ok' }` com banco
- [x] 5.6 Teste do CA-12: `banco-indisponivel.e2e-spec.ts` (ou unitário do `PrismaService`) › sem `DATABASE_URL` a inicialização falha com `DATABASE_URL não definida`
- [x] 5.7 Teste do CA-11: `migracoes.e2e-spec.ts` › banco temporário vazio, `migrate deploy`, confere tabela, índice em `plannedDate` (`pg_indexes`), padrões via INSERT, recusa de 201 caracteres e `prisma migrate diff --exit-code` sem diferença; derruba o banco temporário no fim
- [x] 5.8 Teste do CA-5: com o banco e2e limpo, rodar `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e` e os testes do web; nenhuma expectativa alterada

## 6. CI e documentação

- [x] 6.1 `ci.yml`: serviço `postgres:16` com healthcheck, `TEST_DATABASE_URL`/`E2E_DATABASE_URL` para ele, passo `prisma migrate deploy`/`db:test:prepare` antes de `pnpm test`; manter os SHAs fixados das actions
- [x] 6.2 `AGENTS.md`: visão geral (banco), comandos `db:*`, `.env.example`, rodar testes com banco (`pnpm db:up` antes, dois bancos de teste, portas, Docker parado); `README.md` com nota curta
- [x] 6.3 Skills: `api-nest` (service usa Prisma, não guardar estado em memória, 503, `async`, migrar com `db:migrate`) e `testes` (banco de teste, limpeza, `fileParallelism`); corrigir a menção "API em memória" e a observação do `jornada-agenda`
