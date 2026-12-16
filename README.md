# Fluxo

Monorepo com Turborepo e workspaces do pnpm:

- `apps/api`: backend em NestJS (porta 3001, prefixo global `api`)
- `apps/web`: frontend em Next.js com App Router (porta 3000)
- `packages/contracts`: tipos TypeScript compartilhados (`Todo`, `CreateTodoInput`)

Persistência com PostgreSQL e Prisma 7. Projeto de teste do fluxo da squad de agentes. Veja as issues para o escopo e o contrato da API.

## Requisitos

- Node 22 (veja `.nvmrc`)
- pnpm 10 (a versão exata está em `packageManager` no `package.json`; com o Corepack, `corepack enable`)

## Como rodar

A api guarda as tarefas num PostgreSQL (Docker). Com o Docker aberto, um comando faz tudo:

```bash
pnpm install
pnpm dev
```

O `pnpm dev` cria o `.env` a partir do `.env.example` na primeira vez (se a 5432 estiver ocupada, usa a próxima porta livre), sobe o banco, aplica as migrações e roda a api, o web e os contratos. Para rodar só a aplicação, com o banco já no ar: `pnpm dev:app`.

| Serviço | Porta | URL                              |
| ------- | ----- | -------------------------------- |
| api     | 3001  | http://localhost:3001/api/health |
| web     | 3000  | http://localhost:3000            |

```bash
curl localhost:3001/api/health
# {"status":"ok"}
```

A porta da api pode ser trocada com a variável `API_PORT` (`API_PORT=4001 pnpm dev`), que vale para a api e para o rewrite do web. `PORT` também funciona como alternativa, mas só para a api (o `turbo` não a repassa ao web).

## Web (`apps/web`)

Next.js (App Router, TypeScript) na porta 3000. O navegador só fala com a porta 3000: o `next.config.ts` faz o rewrite de `/api/:path*` para `http://localhost:${API_PORT ?? 3001}/api/:path*`.

```bash
curl localhost:3000/api/health
# {"status":"ok"}  (repassado pela api)
```

- **Página inicial:** mostra a marca "Fluxo" (símbolo e nome, `h1` com nome acessível "Fluxo") e o status da api, lido de `GET /api/health` no navegador: "API: ok" ou "API: indisponível" (com a api parada a página continua funcionando).
- **Trocar a porta da api:** defina `API_PORT`, por exemplo `API_PORT=4001 pnpm dev`: a api sobe nessa porta e o rewrite do web aponta para ela. O `turbo.json` repassa `API_PORT` só para as tasks `dev` e `build` do web. O rewrite é resolvido na hora do build, então o `next build` também precisa da variável.
- **Testes:** Vitest + Testing Library (jsdom), em `apps/web/src/**/*.test.tsx`. Rode com `pnpm --filter @lista-tarefas/web test`.
- **Typecheck:** roda `next typegen` antes do `tsc --noEmit` para gerar os tipos das rotas (o `next-env.d.ts` não é versionado).

## Testes de aceite (issue #4)

Escritos antes da implementação da lista de tarefas (#5 api, #6 tela). Hoje os dois blocos estão ativos (a api desde a #5, a tela desde a #6):

- **API** (`apps/api/test/todos.e2e-spec.ts`, vitest + supertest): o marcador de pendente foi removido pela #5: os testes rodam sempre, no `pnpm test` e no CI.
- **Tela** (`apps/e2e/tests/todos.spec.ts`, Playwright): ativos desde a #6, rodam sempre e bloqueiam o merge.
- **Rodar de verdade** (da raiz): `pnpm test:acceptance` roda a api e a tela, `pnpm test:acceptance:api` só a api e `pnpm test:acceptance:e2e` só a tela. Os três passam pelo turbo com `RUN_ACCEPTANCE=1`, então os builds de `contracts`, api e web rodam (ou vêm do cache, se nada mudou) antes dos testes. Num clone novo não é preciso buildar nada à mão. Não rode `playwright test` ou `vitest run` direto para os aceites: sem o build, a `webServer` não encontra `apps/api/dist/main.js` e o Next, ou testa um build antigo.
- **E2E:** `apps/e2e` sobe a api e o web já compilados (o turbo roda os builds antes). Num ambiente novo, instale o navegador com `pnpm --filter @lista-tarefas/e2e exec playwright install chromium`. O `smoke.spec.ts` não depende da implementação e roda sempre.

## Scripts (na raiz, todos via turbo)

| Comando          | O que faz                           |
| ---------------- | ----------------------------------- |
| `pnpm dev`       | Prepara o `.env`, sobe o banco, aplica as migrações e roda os apps |
| `pnpm dev:app`   | Só os apps, com o banco já no ar |
| `pnpm build`     | Compila todos os pacotes            |
| `pnpm lint`      | Roda o oxlint                       |
| `pnpm typecheck` | Roda o `tsc --noEmit`               |
| `pnpm test`      | Roda os testes (vitest e Playwright) |

### Banco de dados

`pnpm db:up`, `pnpm db:down`, `pnpm db:migrate` e `pnpm db:reset` cuidam do banco de desenvolvimento. Os testes usam bancos próprios (`lista_tarefas_test` e `lista_tarefas_e2e`) no mesmo servidor, criados e migrados por `pnpm db:test:prepare`; com o banco parado, rode `pnpm db:up` antes de `pnpm test`. Porta 5432 ocupada: `POSTGRES_PORT=5433 pnpm db:up` e a mesma variável nos comandos de teste.

O CI (`.github/workflows/ci.yml`) sobe um `postgres:16` e roda lint, typecheck, test e build em todo pull request e em todo push na `main`.
