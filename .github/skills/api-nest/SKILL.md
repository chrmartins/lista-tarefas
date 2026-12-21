---
name: api-nest
description: Ensina a adicionar endpoints e regras de domínio na API NestJS deste monorepo. Use ao criar ou alterar rotas, validação HTTP ou serviços da API.
---

# Endpoints da API

1. Coloque cada domínio em `apps/api/src/<feature>/`; conecte o controller e service no módulo da feature.
2. Deixe o controller traduzir a rota e o body em chamadas do service. Mantenha validação e regra de negócio no service.
3. Use tipos de `@lista-tarefas/contracts` para respostas e entradas aceitas, mas valide dados externos em runtime.
4. Use exceções Nest apropriadas para erros HTTP. Preserve o formato de erro já esperado pelos clientes.
5. Se o endpoint afeta o contrato público, atualize o contrato compartilhado e os testes HTTP.

## Banco (Prisma)

- O service é `async` e usa `PrismaService`; o controller devolve `Promise<T>`. Datas de calendário (`plannedDate`) vão como meia-noite UTC e voltam com `toISOString().slice(0, 10)`; `orderBy: { id: 'asc' }` em listagens.
- Mudou o schema (`apps/api/prisma/schema.prisma`)? Siga a skill `migracao-prisma` (gerar, testar e aplicar no banco de desenvolvimento). Em resumo: rode `pnpm db:migrate` e commite a migração gerada; o cliente (`src/generated/prisma`) é gerado, ignorado pelo git e importado de `../generated/prisma/client.js`. O `db:migrate` nem sempre regera o cliente: confira se o campo novo aparece em `apps/api/src/generated/prisma/models/<Modelo>.ts` e, se não, rode `pnpm --filter @lista-tarefas/api exec prisma generate`.
- Falha de conexão vira 503 `Banco de dados indisponível` pelo filtro de `configureApp` (`database-unavailable.filter.ts`); `/api/health` consulta o banco. Valide texto e ids antes de ir ao banco (NUL e inteiro acima de 2147483647 estouram o Postgres). Outros erros do Prisma (`P2025` = não encontrado) são tratados no service.
- Prisma 7: a URL de conexão vem de `apps/api/prisma.config.ts` (`datasource.url`, lido de `DATABASE_URL`), não do `schema.prisma`. O cliente gerado (`src/generated/prisma`) usa `@prisma/adapter-pg` com um `pg.Pool` próprio, criado em `PrismaService` com `pool.on('error')`, para que a queda de uma conexão ociosa não derrube o processo. `PrismaService` não lança se o banco estiver fora (só falha sem `DATABASE_URL`).
- Carregar o `.env` da raiz é feito por flag de linha de comando (`node --env-file-if-exists=../../.env`, nos scripts `dev` e `start`) ou por `prisma.config.ts`; `NODE_OPTIONS` não aceita `--env-file-if-exists`. Nunca leia o `.env` para copiar valores.
- Unicidade de nome sem índice de expressão (TESTE-19, `projetos.service.ts`): o Prisma não representa `lower(name)` no schema, então a checagem vai no service, dentro da trava consultiva que já serializa as escritas, com `SELECT … WHERE lower("name") = lower(${name})` em SQL cru. Não use `mode: 'insensitive'`: vira ILIKE e `%` e `_` do nome viram curinga. O 409 vem do service, não do banco.
- Exclusão lógica (TESTE-10): `DELETE` só grava `Todo.deletedAt`; toda leitura e escrita filtra `deletedAt: null` (inclusive o `PATCH`, que dá 404). `POST /api/todos/:id/restore` limpa a marca só dentro de `RESTORE_WINDOW_MS` (60 s, relógio do service) e usa `updateMany` condicional para duas chamadas simultâneas terem um só vencedor (404 inexistente/purgada, 409 não excluída, 410 prazo vencido). `purgeExpired()` apaga de vez as vencidas dentro de `remove`, `create` e `restore` (sem job agendado). Novas leituras devem filtrar `deletedAt: null`.

## Sessão e dono dos dados (TESTE-20)

- Toda rota exige sessão: `SessaoGuard` é global (`APP_GUARD` em `auth/auth.module.ts`). Rota que deve ficar aberta leva `@Publica()` (`auth/publica.ts`); hoje são só health, cadastro e entrar.
- O service recebe o usuário com `@SessaoAtual()` e filtra pelo dono na própria busca (`findFirst({ where: { id, userId } })`). Recurso de outra conta responde 404 igual ao inexistente. Nunca aceite `userId` do corpo ou da consulta.
- Id de raia ou de cartão vindo no corpo também é checado contra a conta (o 404 vale para ele).
- Login e cadastro: o IP vem de `auth/ip-do-cliente.ts`, o único lugar que lê o `X-Forwarded-For`, pelo último valor (o acrescentado pela borda); o começo pode ser forjado.
- Erro do parser de JSON cita o trecho recebido, que pode ter a senha: em `/api/auth/*` o filtro troca por mensagem fixa (`auth/corpo-invalido.ts`).
- Banco fora com cookie dá 503, não 401, e não apaga o cookie (o 401 faria o navegador sair à toa).

## Modo leitura, assinatura e serviço externo (TESTE-21)

- `ModoLeituraGuard` (`apps/api/src/assinatura/modo-leitura.guard.ts`, global, depois do `SessaoGuard`) responde 402 "Assine para voltar a editar" a todo POST, PATCH, PUT e DELETE quando a conta está em `leitura`. Rota de escrita nova já nasce barrada: não repita a checagem de situação no controller ou no service.
- Libere uma rota só com `@LivreNoModoLeitura()` (`assinatura/livre-no-modo-leitura.ts`), e só quando ela não grava dado do usuário (sessão, assinatura, webhook).
- Rota de escrita nova entra em `rotasDeEscrita()` de `apps/api/test/modo-leitura.e2e-spec.ts`: sem ela, o teste do CA-6 falha, porque confere se a lista tem todas as escritas.
- Webhook que confere assinatura precisa do corpo cru: `NestFactory.create(AppModule, { rawBody: true })` (`apps/api/src/main.ts`) e `req.rawBody` na rota. Não instale `express` para isso: o Nest já usa `@nestjs/platform-express`. O `apps/api/test/servidor-e2e.mjs` usa as mesmas opções de criação.
- Serviço externo (Stripe) fica atrás de uma classe injetável (`assinatura/stripe.gateway.ts`, SDK oficial com a versão de API fixada no código). Os testes trocam por um falso com `overrideProvider`; nenhum teste chama a rede.

## Referências e exemplo

- Controller: `apps/api/src/todos/todos.controller.ts`
- Regra/validação: `apps/api/src/todos/todos.service.ts`
- Registro do domínio: `apps/api/src/todos/todos.module.ts`
- Teste HTTP: `apps/api/test/todos.e2e-spec.ts`

O controller existente usa `@Get()` para `findAll()`, `@Post()` para `create(@Body() body: unknown)` e `@Patch(':id')` para `update`, todos devolvendo `Promise<T>`. O service valida a entrada com os esquemas de `@lista-tarefas/contracts` antes de gravar com o `PrismaService`, e lança `BadRequestException` para entrada inválida e `NotFoundException` para id inexistente.

## Busca

`GET /api/todos/search?q=&status=&priority=` (declarado antes das rotas com `:id`) sempre responde `{ items, total }`. `q` (1 a 200 caracteres, aparado) procura em título e descrição sem diferenciar maiúsculas/minúsculas e acentos (`unaccent(lower(...)) LIKE` via `$queryRaw` parametrizado; `\`, `%` e `_` escapados). `status` (`pendentes`|`concluidas`) e `priority` são opcionais; inválidos dão 400 (ordem de mensagem: `q`, `status`, `priority`). Só tarefas não excluídas, ordenadas por `plannedDate` desc e `id` desc, no máximo `SEARCH_LIMIT` (50); `total` conta as correspondências já filtradas. Contagem e página rodam numa única `$transaction` com `RepeatableRead`.

## Evite

- Colocar regra de domínio ou parsing complexo no controller.
- Tratar `@Body()` como confiável só porque existe um tipo TypeScript.
- Guardar dados em memória ou em variável de módulo: o estado vive no PostgreSQL, acessado pelo `PrismaService` (`apps/api/src/prisma/`).
- Usar imports relativos sem `.js` no backend ESM.
