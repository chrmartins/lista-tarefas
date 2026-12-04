# Persistir as tarefas num PostgreSQL com Prisma

Card: TESTE-8
Base: 3ba8522570c95c092c4f83591c9456b551ce8491
Tipo: refatoração
Aprovação visual: não

## Contexto

Hoje a API guarda as tarefas num array dentro do `TodosService`: tudo some
quando a API reinicia. O card troca esse armazenamento por um PostgreSQL 16
(Docker local) acessado com Prisma. É uma refatoração de **uma camada só**
(armazenamento), então é uma spec só. O comportamento da API e da tela não
muda: a prova é a suíte atual passando sem mudar expectativas. O que é novo
(dados sobrevivem ao reinício, banco fora do ar, migrações, datas sem fuso)
ganha testes novos.

Pré-requisito do implementador: o **daemon do Docker precisa estar rodando**
(`docker info` sem erro) para `pnpm db:up`. Se estiver parado, **parar e
avisar o desenvolvedor**; não tentar abrir o Docker Desktop nem mexer em
serviços do sistema. Com a 5432 ocupada, use outra `POSTGRES_PORT` (sem matar
processo; hoje ela está livre).

## O que muda

- `docker-compose.yml` na raiz: serviço `db` (`postgres:16`), volume nomeado,
  healthcheck (`pg_isready`), porta `${POSTGRES_PORT:-5432}:5432`. Scripts na
  raiz: `db:up`, `db:down`, `db:migrate` (migrate dev), `db:reset` (recria o
  banco de desenvolvimento) e o auxiliar `db:test:prepare` (ver abaixo).
- `.env.example` na raiz com `DATABASE_URL` e `POSTGRES_PORT` de exemplo
  (o `.gitignore` já ignora `.env` e `.env.*`, exceto o exemplo). O `.env`
  real não é lido nem escrito pelos agentes.
- Prisma em `apps/api`: `prisma/schema.prisma` (modelo `Todo`, enum
  `Priority` alta/media/baixa, `plannedDate` `@db.Date`, `createdAt`
  `@db.Timestamptz(3)`, `title` `@db.VarChar(200)`, `description`
  `@db.Text?`, índice em `plannedDate`), migração inicial em
  `prisma/migrations/` gerada pelo Prisma e commitada, `prisma.config.ts`.
- `PrismaModule`/`PrismaService` (conecta no início, desconecta no
  encerramento; falha de conexão no início é registrada em log e não derruba a
  API). Filtro de exceções que converte erro de conexão do Prisma em 503,
  registrado em `configureApp` (compartilhado com os testes).
- `TodosService` passa a `async` e usa o Prisma em `findAll`, `create` e
  `update`, com as mesmas regras e mensagens. Controller devolve
  `Promise<Todo>`. O Zod dos contratos continua sendo a validação.
- `HealthController` consulta o banco: `200 {status:'ok'}` como hoje, ou `503`
  quando o banco não responde. A tela já trata resposta não-ok como
  "API: indisponível" (`checkApiHealth`), sem mudança de web.
- Testes: banco próprio de teste para a API (`lista_tarefas_test`) e outro para
  o Playwright (`lista_tarefas_e2e`), nunca o de desenvolvimento; migrações
  aplicadas antes da suíte; tabela limpa entre os testes.
- CI: serviço `postgres:16`, `DATABASE_URL`s de teste e migrações antes dos
  testes.
- Docs: `AGENTS.md` (comandos de banco, rodar testes com banco), `README.md`
  (nota curta), skills `.github/skills/api-nest` e `.github/skills/testes`
  (`.claude/skills/*` são links para elas).

## Fora do escopo

Deploy em produção, backups, pool de conexões gerenciado, autenticação e
usuários, qualquer mudança de tela ou de contrato (`packages/contracts` só
muda se o CA-10 exigir), seed de dados, soft delete, novas rotas.

## Critérios de aceite

Os CA-1 a CA-4 são a suíte atual, sem mudar expectativas (só o preparo: banco
em vez de memória, `await` no service).

- **CA-1** Dado o banco de teste migrado e vazio, quando rodam os testes HTTP de listagem, criação e ordem, então passam como estão: `todos.e2e-spec.ts` › "CA-3: lista tudo ou somente datas dentro do intervalo inclusivo e preserva dados em erros", "com a api recém-iniciada retorna 200 e []", "lista as tarefas na ordem de criação", "CA-2: cria com data explícita ou fallback UTC e prioridade padrão ou informada", "cria a tarefa com title aparado, done false e createdAt em ISO" (id 1 na primeira tarefa de cada teste), os de título e os de data inválida ("CA-5: rejeita datas inválidas…", "CA-8: rejeita data omitida…", "um POST inválido não consome o id…", "CA-2: POST inválido preserva tarefas preexistentes e não consome id")
- **CA-2** Dado o banco de teste, quando rodam os testes de PATCH `{ done }` e de erros de PATCH, então passam como estão: `todos.e2e-spec.ts` › "CA-1: conclui uma tarefa pendente…", "CA-2: reabre uma tarefa concluída…", "CA-3: rejeita done ausente…", "CA-4: rejeita identificadores inválidos…", "CA-5: retorna 404 para identificador positivo inexistente…", "CA-2: PATCH prioriza id inválido, depois corpo inválido e por último id inexistente", "CA-4: altera prioridade e conclusão isoladamente e não sofre mutações em falhas"
- **CA-3** Dado o banco de teste, quando rodam os testes de descrição e edição completa, então passam como estão: `todos.e2e-spec.ts` › "CA-1: POST guarda a descrição aparada…", "CA-1: POST recusa 50.001 caracteres…", "CA-2: PATCH aplica um campo ou os quatro e o GET confere", "CA-2: PATCH segue as regras da criação…", "CA-3: PATCH com descrição vazia ou só espaços remove a chave…", "CA-4: PATCH inválido devolve 400…", "CA-5: PATCH { done } sozinho alterna…"
- **CA-4** Dado o banco de teste, quando rodam os testes unitários do service e do health, então os `it` de `todos.service.spec.ts` (incluindo "CA-4: update com campo inválido não altera os campos válidos do mesmo corpo") e `health.controller.spec.ts`/`health.e2e-spec.ts` continuam com as mesmas expectativas (mudam só o preparo e o `await`)
- **CA-5** Dado web e API compilados com o banco de teste do Playwright limpo no início da execução, quando roda `jornada-agenda.spec.ts`, `jornada-tarefas.spec.ts`, `acessibilidade.spec.ts`, `pagina-inicial.spec.ts` e os testes de componente do web, então passam sem mudar nenhuma expectativa
- **CA-6** Dado uma tarefa criada, quando a aplicação é fechada e uma nova instância do app de teste é criada sobre o mesmo banco, então `GET /api/todos` devolve a tarefa idêntica (todos os campos, inclusive `description` e `createdAt`) e a tarefa seguinte recebe o id seguinte, sem reaproveitar
- **CA-7** Dado o banco inacessível (`DATABASE_URL` apontando para uma porta sem banco), quando a API recebe `GET /api/todos`, `POST /api/todos` e `PATCH /api/todos/1`, então responde `503` com a mensagem `Banco de dados indisponível` no formato de erro Nest, o processo e o app continuam de pé e atendendo (também a próxima requisição), e uma entrada inválida continua `400` sem tocar o banco
- **CA-8** Dado o banco inacessível, quando chega `GET /api/health`, então responde `503` com corpo que informa a indisponibilidade do banco (`{ status: 'error', database: 'unavailable' }`); com o banco no ar continua `200 { status: 'ok' }`, corpo idêntico ao de hoje
- **CA-9** Dado o processo rodando em fusos extremos (`America/Los_Angeles` e `Pacific/Kiritimati`), quando se cria e lista tarefas com `plannedDate` `2024-02-29`, `2026-01-01` e `2026-12-31` e se filtra por intervalo com `from`/`to` iguais a essas datas, então `plannedDate` volta exatamente `AAAA-MM-DD`, o filtro inclusivo acerta, e `createdAt` volta em ISO UTC com milissegundos, igual ao devolvido no POST
- **CA-10** Dado um id positivo seguro maior que o inteiro do banco (ex.: `2147483648`) ou um texto com caractere NUL (`\u0000`) no título ou na descrição, quando se faz `PATCH /api/todos/2147483648` ou `POST`/`PATCH` com esse texto, então o id inexistente devolve `404 Tarefa não encontrada` (como hoje) e o texto com NUL devolve `400` com a mensagem do campo, nunca `500`
- **CA-11** Dado um banco vazio, quando se aplica `prisma migrate deploy`, então a tabela existe com índice em `plannedDate`, os padrões `done=false`, `priority='media'` e `createdAt` preenchido valem num INSERT só com `title` e `plannedDate`, `title` recusa 201 caracteres, e `prisma migrate diff` entre as migrações e o `schema.prisma` não mostra diferença
- **CA-12** Dado `DATABASE_URL` ausente, quando a API sobe, então falha logo com a mensagem `DATABASE_URL não definida` (a conexão nunca vem do código)

## Decisões do desenvolvedor

- Prisma + PostgreSQL 16 no Docker, `DATABASE_URL` por ambiente, banco de teste separado do de desenvolvimento, `POSTGRES_PORT` configurável, CI com `postgres:16`: pedidos no card.
- A suíte atual é a prova; testes novos só para o que é novo (reinício, banco fora do ar, migrações): pedido no card.
- Os testes unitários do service podem usar o Prisma contra o banco de teste ou um repositório falso, o que exigir menos mudança: autorizado no card.

## Decisões tomadas sem consulta

- Prisma **7.10.1** (última estável; a tag `latest` do npm é 8.0.0-rc, candidata). O implementador confere `npm view prisma versions` e fixa a versão exata; no 7 o cliente usa `prisma.config.ts`, gerador `prisma-client` com `output` e adaptador `@prisma/adapter-pg` (`pg`). Consultar a documentação instalada em `node_modules` e ajustar o que mudar.
- Cliente gerado em `apps/api/src/generated/prisma` (gitignored, fora do lint), gerado por `prisma generate` num script `generate` do pacote da API, tarefa do Turbo antes de `build`, `lint`, `typecheck` e `test`, e no `postinstall` da API. `pnpm-workspace.yaml` ganha `onlyBuiltDependencies` para `prisma`, `@prisma/engines` e `@prisma/client` (pnpm 10 bloqueia scripts de instalação).
- **Dois bancos de teste**: `lista_tarefas_test` (Vitest da API) e `lista_tarefas_e2e` (Playwright), porque `pnpm test` roda a API e o Playwright em paralelo pelo Turbo e a limpeza de um apagaria os dados do outro. Mesmo servidor Postgres do desenvolvimento, outro nome de banco; URLs de teste montadas por padrão em `postgresql://postgres:postgres@localhost:${POSTGRES_PORT:-5432}/<nome>` e sobrescrevíveis por `TEST_DATABASE_URL` / `E2E_DATABASE_URL` (a de desenvolvimento nunca é usada nos testes; o setup recusa uma URL cujo banco não termine em `_test` ou `_e2e`).
- `db:test:prepare <test|e2e>` (script Node em `apps/api/scripts/`, usa `pg`, serve local e CI): cria o banco se faltar (conectando em `postgres`), roda `prisma migrate deploy` nele e, para `e2e`, esvazia a tabela (`TRUNCATE ... RESTART IDENTITY`), pois a suíte Playwright já assume API vazia no início (aprendizado TESTE-2). Vitest chama a preparação num `globalSetup`; os scripts `test:e2e*`, `test:qa`, `test:telas` da raiz e o `test` do pacote e2e chamam `db:test:prepare e2e` antes do Playwright.
- Os scripts de teste **não sobem o Docker**: se o banco estiver fora, a preparação falha com a mensagem "banco de teste inacessível: rode `pnpm db:up`". Quem sobe é o desenvolvedor (`db:up`) ou o serviço do CI.
- Entre os testes da API, `beforeEach` esvazia a tabela com `TRUNCATE "Todo" RESTART IDENTITY` (id volta a 1, como na instância nova em memória); `vitest.config.ts` ganha `fileParallelism: false` porque os arquivos compartilham o banco.
- Datas: `plannedDate` entra como `new Date(\`${d}T00:00:00.000Z\`)` e sai com `toISOString().slice(0, 10)`; o filtro usa `gte`/`lte` com esses valores. `createdAt` é definido pelo service (`new Date()`, como hoje) para não depender do relógio da VM do Docker; o padrão `now()` fica no schema para inserts diretos.
- Ordem: `orderBy: { id: 'asc' }` em toda listagem.
- `description` vazia vira `null` no banco e a chave some da resposta; `null` nunca vai ao cliente.
- `update`: um `prisma.todo.update` só com os campos enviados (sem ler antes); `P2025` vira 404 `Tarefa não encontrada`. Ids acima de 2147483647 viram 404 sem consultar o banco (evita estouro de inteiro, hoje 404). Ordem de validação preservada: id, corpo, existência.
- NUL: o Postgres recusa `\u0000` em texto e o Zod hoje aceita; a recusa entra como `refine` nos esquemas de título e descrição em `packages/contracts` (mesmas mensagens), única mudança de regra, forçada pelo banco, com teste no contrato.
- 503: filtro global que mapeia erros de conexão do Prisma/driver (`P1001`, `P1002`, `P1017`, `ECONNREFUSED`, falha de inicialização) para `ServiceUnavailableException('Banco de dados indisponível')`; outros erros do Prisma seguem como 500. Se usar `Pool` do `pg` direto, registrar `pool.on('error', log)`: sem isso, queda do banco com conexão ociosa derruba o processo Node.
- Testes novos: `apps/api/test/persistencia.e2e-spec.ts` (CA-6, CA-9, CA-10), `apps/api/test/banco-indisponivel.e2e-spec.ts` (CA-7, CA-8, CA-12), `apps/api/test/migracoes.e2e-spec.ts` (CA-11); `todos.service.spec.ts` usa o Prisma contra o banco de teste (menos mudança que um repositório falso); só vira `async`/`await` e `rejects.toThrow`, expectativas iguais.
- `HealthController` ganha o `PrismaService` por construtor, e `health.controller.spec.ts` só adapta o preparo e o `await` (registrado como mudança de preparo).
- Concorrência: duas PATCH de campos diferentes na mesma tarefa deixam de poder perder uma a outra (o `update` grava só o que veio); duas criações simultâneas recebem ids distintos pela sequência do banco. Falhas de validação continuam não consumindo id porque rejeitam antes do banco; uma criação que falha no banco pode deixar um buraco na sequência (aceito).
- Sem Playwright novo nem jornada nova: a jornada existente é a prova (CA-5); nenhuma tela muda, sem telas.
- Preparo dos testes antigos (expectativas intactas): `todos.service.spec.ts` ganhou `PrismaService` real, `resetTodos()` no `beforeEach`, `async`/`await` e `rejects.toThrow`; `health.controller.spec.ts` constrói o `HealthController` com `PrismaService` e usa `await`; `todos.e2e-spec.ts` só chama `resetTodos()` no `beforeEach`; `health.e2e-spec.ts` não mudou.
- Infra de teste em `apps/api/scripts/test-db.mjs` (+ `.d.mts`), compartilhada por `prepare-test-db.mjs`, Vitest (`globalSetup`, `env.DATABASE_URL`) e `playwright.config.ts`; padrão do usuário/senha do compose e das URLs de teste: `postgres`/`postgres`.
- `dev` da API usa `nest start --watch --exec 'node --env-file-if-exists=../../.env'` e `start` usa `node --env-file-if-exists=…` (o `NODE_OPTIONS` não aceita essa flag); `prisma.config.ts` carrega o `.env` da raiz se existir.
- `turbo.json`: `globalPassThroughEnv` com `DATABASE_URL`, `TEST_DATABASE_URL`, `E2E_DATABASE_URL`, `POSTGRES_PORT`; tarefa `generate` e `@lista-tarefas/api#{build,lint,typecheck,test}` dependem dela; `api#test` e `e2e#test` com `cache: false` (testes de banco não podem vir do cache). `.oxlintrc.json` ignora `**/generated/**`.
- CA-12 e CA-7 testados no processo do Vitest trocando `process.env.DATABASE_URL`; CA-11 usa `prisma migrate diff --from-config-datasource --to-schema` sobre um banco temporário `lista_tarefas_migracoes_<ts>_test`, derrubado no fim.
