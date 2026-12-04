# Antes do commit

Estas mudanças estão no working tree do branch `feat/TESTE-7`, sem commit. Para
levá-las ao card, crie o branch e faça o commit a partir dele:

```
git switch -c feat/TESTE-8
git add -A        # ou os caminhos revisados; confira antes com git status
git commit        # use a mensagem da seção abaixo
```

Revise o diff antes de commitar. As specs (`specs/TESTE-8/` e
`specs/aprendizados.md`) vão junto no commit. Não entram: o `.env` real e as
imagens em `specs/*/telas/` (ignoradas pelo `.gitignore`; este card não tem
telas). Entram obrigatoriamente: `pnpm-lock.yaml`, as migrações em
`apps/api/prisma/migrations/`, `docker-compose.yml` e `.env.example`.

## Commit

refactor(api): persistir tarefas em PostgreSQL com Prisma (TESTE-8)

Substitui o array em memória do TodosService por PostgreSQL 16 (Docker local)
acessado com Prisma 7. Dados sobrevivem ao reinício da API; o banco fora do ar
responde 503 sem derrubar o processo. A API não muda de contrato, e a suíte
HTTP atual passa sem mudar expectativas (só preparo e await).

- Tabela Todo com migração inicial; banco de teste separado para a API e para o Playwright
- Filtro 503 para erro de conexão; /api/health consulta o banco
- Regra única de comportamento: NUL em título e descrição vira 400 (forçado pelo Postgres)
- CI com serviço postgres:16 e migrações antes dos testes

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

## PR

Persistir tarefas no PostgreSQL com Prisma (TESTE-8)

### O que muda

- A API guarda as tarefas num PostgreSQL 16 (Docker local, `docker-compose.yml`) acessado com Prisma 7. Antes, tudo sumia quando a API reiniciava.
- Migração inicial em `apps/api/prisma/migrations/`; `plannedDate` é data de calendário (`@db.Date`), `createdAt` é `timestamptz`.
- Banco indisponível: `GET`, `POST` e `PATCH` respondem 503 `Banco de dados indisponível`, a API segue atendendo, e `/api/health` responde 503 `{ status: 'error', database: 'unavailable' }`. Com o banco no ar, `/api/health` segue `200 { status: 'ok' }`.
- Sem `DATABASE_URL`, a API não sobe (mensagem `DATABASE_URL não definida`).
- Testes da API usam `lista_tarefas_test` e o Playwright usa `lista_tarefas_e2e`; nunca o banco de desenvolvimento.
- Mudança de regra única: título e descrição recusam o caractere NUL (`\u0000`) com 400 no contrato (`packages/contracts`), porque o Postgres não aceita NUL em texto. Antes isso chegaria ao banco e daria 500.
- Sem mudança de tela, de contrato HTTP nem de jornada. Nenhum teste de web ou Playwright foi alterado.

### Evidências

Critérios: 12, todos provados. Sem critérios visuais (sem telas).

| Critério | Tipo | Teste |
|---|---|---|
| CA-1 | integração | `apps/api/test/todos.e2e-spec.ts`: listagem, criação, ordem, datas e POST inválido (suíte atual, sem mudar expectativas) |
| CA-2 | integração | `apps/api/test/todos.e2e-spec.ts`: PATCH de `done`, ids e 404 (suíte atual) |
| CA-3 | integração | `apps/api/test/todos.e2e-spec.ts`: descrição e edição completa (suíte atual) |
| CA-4 | unitário | `apps/api/src/todos/todos.service.spec.ts`, `apps/api/src/health/health.controller.spec.ts`, `apps/api/test/health.e2e-spec.ts` (suíte atual) |
| CA-5 | e2e | `apps/e2e/tests/jornada-agenda.spec.ts`, `jornada-tarefas.spec.ts`, `acessibilidade.spec.ts`, `pagina-inicial.spec.ts` (sem alteração) e testes de componente do web |
| CA-6 | integração | `apps/api/test/persistencia.e2e-spec.ts`: "CA-6: a tarefa sobrevive a uma nova instância do app…" |
| CA-7 | integração | `apps/api/test/banco-indisponivel.e2e-spec.ts`: "CA-7: GET, POST e PATCH dão 503…" |
| CA-8 | integração | `apps/api/test/banco-indisponivel.e2e-spec.ts`: "CA-8: /api/health dá 503…" e "com o banco no ar…" |
| CA-9 | integração | `apps/api/test/persistencia.e2e-spec.ts`: "CA-9: com o processo em %s…" (Los Angeles e Kiritimati) |
| CA-10 | integração e contrato | `apps/api/test/persistencia.e2e-spec.ts`: "CA-10: id acima do inteiro…" e "CA-10: NUL…"; `packages/contracts/src/todo.test.ts`: "CA-10: título e descrição recusam o caractere NUL…" |
| CA-11 | integração | `apps/api/test/migracoes.e2e-spec.ts`: tabela, índice, padrões, limite de 200 e `prisma migrate diff` sem diferença |
| CA-12 | integração | `apps/api/test/banco-indisponivel.e2e-spec.ts`: "CA-12: sem DATABASE_URL…" |

Verificação final: build (4 tarefas), typecheck (6 tarefas), lint (0 erros; 4 avisos `no-base-to-string` que já existiam na base, em `apps/web`), `pnpm test` com contracts 44, web 137, API 64 (7 arquivos) e Playwright 9, e as jornadas com `--repeat-each=2`. Tudo com `POSTGRES_PORT=5433 WEB_PORT=3100 API_PORT=3101`.

### Decisões

Do desenvolvedor (pedidos no card):
- Prisma e PostgreSQL 16 no Docker, `DATABASE_URL` por ambiente, banco de teste separado do de desenvolvimento, `POSTGRES_PORT` configurável, CI com `postgres:16`.
- A suíte atual é a prova; testes novos só para o que é novo (reinício, banco fora do ar, migrações, fusos, NUL).
- Testes unitários do service usam o Prisma contra o banco de teste, sem repositório falso.

Tomadas sem consulta (principais):
- Prisma 7.10.1, versão exata. A tag `latest` do npm é a candidata 8.0.0-rc.
- Cliente gerado em `apps/api/src/generated/prisma` (ignorado pelo git), gerado no `postinstall` e pela tarefa `generate` do Turbo.
- Dois bancos de teste no mesmo servidor, porque `pnpm test` roda API e Playwright em paralelo.
- `db:test:prepare` cria o banco, aplica as migrações e, no `e2e`, esvazia a tabela. Os scripts de teste não sobem o Docker.
- Limpeza entre testes da API com `TRUNCATE ... RESTART IDENTITY`; `fileParallelism: false`.
- `createdAt` vem do service (como antes); `plannedDate` entra e sai como meia-noite UTC.
- `description` vazia vira `null` no banco e a chave some da resposta.
- Ids acima de 2147483647 viram 404 sem consultar o banco.
- Filtro 503 mapeia erros de conexão do Prisma e do driver; outros erros seguem como 500.
- `pool.on('error')` registrado: sem ele, queda do banco com conexão ociosa derruba o processo.
- `api#test` e `e2e#test` com `cache: false` no Turbo (testes de banco não vêm do cache).
- Concorrência: um PATCH deixa de apagar campos do outro; criações simultâneas recebem ids distintos.

### Como rodar localmente

1. Docker em execução (`docker info` sem erro).
2. `pnpm install` (um clone novo precisa dele: o `postinstall` gera o cliente do Prisma).
3. `cp .env.example .env` e ajuste. Se a porta 5432 estiver ocupada por outro projeto, use outra porta e a mesma nos dois campos: `POSTGRES_PORT=5433` e `DATABASE_URL=postgresql://postgres:postgres@localhost:5433/lista_tarefas`. Não mate o processo que ocupa a porta.
4. `POSTGRES_PORT=5433 pnpm db:up` (sem a variável se a 5432 estiver livre).
5. `pnpm db:migrate` (aplica as migrações no banco de desenvolvimento).
6. `POSTGRES_PORT=5433 WEB_PORT=3100 API_PORT=3101 pnpm test`. Os bancos de teste são criados e migrados pelos próprios scripts.
7. Para ver o sistema funcionando: `POSTGRES_PORT=5433 WEB_PORT=3100 API_PORT=3101 pnpm test:qa` (navegador aberto, câmera lenta).

### Pontos de atenção para a revisão

1. O `refine` de NUL é a única mudança de comportamento da API. Confira `packages/contracts/src/todo.ts`.
2. Uma criação que falha no banco pode deixar um buraco na sequência de ids (aceito).
3. `pnpm db:reset` roda `prisma migrate reset --force --skip-seed` no banco de `DATABASE_URL` (o de desenvolvimento) e apaga os dados dele. Use só quando quiser zerar o banco local.
4. Não foi testado apagar `apps/api/src/generated` para simular um clone limpo (só o `pnpm install` do zero foi conferido).
5. `api#test` e `e2e#test` têm `cache: false` no `turbo.json`.
6. O CI ganhou o serviço `postgres:16` e as migrações antes dos testes. Ainda não foi executado no GitHub.
7. O dev da API usa `node --env-file-if-exists` e o `prisma.config.ts` carrega o `.env` da raiz se ele existir.

### Dívidas encontradas (sugestões de cards futuros)

- `apps/e2e/tests/jornada-tarefas.spec.ts` usa `.last()` para localizar tarefas criadas; preferir localizadores pelo título.
- `apps/e2e/tests/acessibilidade.spec.ts` já mede estilos e animação no navegador; avaliar cobertura apropriada em componente e inspeção visual.
- 4 avisos de lint `no-base-to-string` já existentes na base: `apps/web/src/features/todos/agenda-criacao.test.tsx` (linhas 13, 79, 96) e `agenda-semana.test.tsx` (linha 151); tipar o mock de fetch ou usar `String(...)`.
- CA-11 lê cores computadas como RGB: usar hex nos tokens de hover (`color-mix` vira oklab e quebra a medição).
- `pnpm test` da raiz sobe o e2e em 3000/3001 por padrão (ocupadas no dev); rodar com `WEB_PORT=3100 API_PORT=3101`.
- `text-decoration` do `.is-done` atravessa filhos flex do `li`; só `float` no filho interrompe a propagação no Chromium.
- `getByRole('region')` casa também o Card "Suas tarefas"; filtrar por `name`, como `/^Detalhes de/`. Sem `@testing-library/user-event`: Enter e Espaço em botão só no e2e.

Como ver: `test:qa` (acima). Não há telas: o card não tem critérios visuais.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
