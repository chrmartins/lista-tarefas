# Contexto do repositório

## Visão geral

Monorepo pnpm/Turborepo para uma lista de tarefas. Node 22 (`.nvmrc`), pnpm 10.18.3, TypeScript 6. API NestJS 12, web Next.js 16 (App Router) e React 19; contratos TypeScript são compartilhados. A API guarda tarefas num PostgreSQL 16 (Docker local) acessado com Prisma 7. O navegador fala com o Next na porta 3000; rewrites encaminham `/api/*` à API na porta 3001.

## Estrutura

- `apps/api/src/`: módulos, controllers e services Nest (`prisma/` tem o `PrismaService`; `generated/` é o cliente Prisma, gerado e ignorado pelo git); `apps/api/prisma/`: schema e migrações; `apps/api/scripts/`: preparo dos bancos de teste; `apps/api/test/`: testes HTTP de aceite.
- `apps/web/src/app/`: rotas e layout Next; `apps/web/src/domains/<domínio>/`: UI e hooks por domínio (ver abaixo); `apps/web/src/components/` e `lib/`: o que serve a mais de um domínio (`components/ui` é a biblioteca de UI, `menu-button`, `lib/dates.ts`, `lib/drag.ts` com as peças puras do arrasto: limiar de 6 px, posição da ficha, movimento reduzido).
- `apps/e2e/tests/`: testes Playwright contra web e API compilados.
- `packages/contracts/src/`: tipos compartilhados; publique novos tipos por `index.ts`.
- `.github/skills/`: guias reutilizáveis de implementação.
- `specs/<card>/`: especificações do fluxo SDD (ver a skill `sdd-spec`).

Web, por domínio (`apps/web/src/`):

- `domains/<d>/`: um domínio (`todos`, `health`). Subpastas por assunto (em `todos`: `agenda/`, `tarefa/`, `criar/`, `busca/`, `arrastar/`, `aviso/`, `dados/`, `estado/`, `lib/`), `index.ts` com só o que o resto do app usa e `tests/` para os testes que montam o painel inteiro. Teste de um arquivo só fica ao lado dele (`linkify.test.ts`).
- Importação: dentro do domínio, caminhos relativos; para fora (`components/`, `lib/`, outro domínio), alias `@/`. Um domínio importa de `components/`, `lib/` e de outro domínio só pelo `index.ts`; `app/` importa de um domínio só pelo `index.ts`; `components/` e `lib/` nunca importam de `domains/`. `domains/estrutura.test.ts` confere essas regras e os limites de tamanho dos arquivos.
- Código que serve a mais de um domínio sobe para `components/` (UI) ou `lib/` (funções, como `lib/dates.ts`).

## Comandos

Todos abaixo rodam da raiz:

- Instalar: `pnpm install` (CI usa `pnpm install --frozen-lockfile`).
- Desenvolvimento: `pnpm dev` (`scripts/dev.mjs`: cria o `.env` a partir do exemplo se faltar, sobe o banco com `docker compose up -d --wait`, aplica `prisma migrate deploy` e roda `pnpm dev:app`, que é o `turbo run dev`); API e web usam portas 3001 e 3000. Só os apps: `pnpm dev:app`. O `pnpm dev` aplica as migrações mas não regenera o cliente Prisma: depois de mudar o schema, rode `pnpm --filter @lista-tarefas/api exec prisma generate` antes.
- Build: `pnpm build`.
- Lint: `pnpm lint` (oxlint com type-aware).
- Tipos: `pnpm typecheck` (inclui `next typegen` no web).
- Testes: `pnpm test` (Vitest da API/web e Playwright).
- Aceite: `pnpm test:acceptance`; use `pnpm test:acceptance:api` ou `pnpm test:acceptance:e2e` para rodar uma parte.
- Playwright: `pnpm test:e2e` (sem interface), `pnpm test:e2e:ui` (modo UI) ou `pnpm test:e2e:headed` (navegador aberto).
- Jornada ao vivo: `pnpm test:qa` (navegador aberto, `SLOWMO=1000` por padrão).
- Telas: `TELAS_DIR=<caminho absoluto> pnpm test:telas`; use um diretório novo, pois o gerador não sobrescreve imagens.
- Os scripts `test:e2e*`, `test:qa` e `test:telas` compilam antes de rodar e usam `WEB_PORT=3100` e `API_PORT=3101` por padrão; altere ambas quando necessário.
- Se as portas padrão do Playwright estiverem ocupadas, use portas livres nos dois serviços, por exemplo: `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`. Defina `API_PORT` na execução do Turbo, pois o rewrite do Next é incorporado ao build da web.
- Banco: `pnpm db:up` sobe o Postgres (`docker-compose.yml`, projeto `lista-tarefas`), `pnpm db:down` o para, `pnpm db:migrate` roda `prisma migrate dev` (cria/aplica migração no banco de desenvolvimento), `pnpm db:reset` recria só o banco de desenvolvimento. Copie `.env.example` para `.env` (ignorado pelo git; agentes não o leem) e ajuste `DATABASE_URL`/`POSTGRES_PORT`; a API falha ao subir sem `DATABASE_URL` e responde 503 se o banco cair.
- Testes com banco: rode `pnpm db:up` antes (os scripts de teste não sobem o Docker; com o banco parado a preparação falha com "rode `pnpm db:up`"). Há dois bancos de teste no mesmo servidor, nunca o de desenvolvimento: `lista_tarefas_test` (Vitest da API) e `lista_tarefas_e2e` (Playwright), porque `pnpm test` roda os dois em paralelo. `pnpm db:test:prepare <test|e2e>` cria o banco, aplica as migrações e, no `e2e`, esvazia as tabelas de tarefas, quadro e recados; o Vitest e os scripts `test:e2e*`, `test:qa` e `test:telas` chamam isso sozinhos. Porta do banco ocupada: `POSTGRES_PORT=5433 pnpm db:up` e a mesma variável nos comandos de teste (`TEST_DATABASE_URL`/`E2E_DATABASE_URL` sobrescrevem as URLs).
- Build e dev: `nest build` apaga `apps/api/dist` e o web grava em `apps/web/.next`, as mesmas pastas do `pnpm dev`. Depois de `pnpm build` ou de qualquer `test:e2e*`/`test:qa`/`test:telas` com o dev ligado, a API em 3001 cai (ou serve versão antiga): reinicie o `pnpm dev` e recarregue sem cache. Para testar sem tocar no dev, compile e rode os testes numa cópia do repositório.
- Migração nova: os testes migram só os bancos `_test` e `_e2e`. O banco de desenvolvimento a recebe quando o `pnpm dev` sobe (`prisma migrate deploy`); lembre de rodar o `prisma generate` antes.
- Variáveis da assinatura (Stripe), todas só por nome, em `.env.example`: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID`, `APP_URL`. Sem elas a API sobe e as rotas de assinatura respondem 503; nos testes a Stripe é falsa (`apps/api/test/support/stripe-falso.ts`, `servidor-e2e.mjs`), sem rede.
- E-mail (Resend), só por nome, em `.env.example`: `RESEND_API_KEY` e `EMAIL_FROM` (opcional; o padrão é `Fluxo <onboarding@resend.dev>`, o remetente de teste do Resend). Sem a chave a API sobe e `EmailGateway.enviar` devolve `{ enviado: false }` com um aviso no log; nunca lança. Nos testes o SDK é falso (`apps/api/src/email/email.gateway.spec.ts`), sem rede.
- **Fluxo SDD (tag2sdd, só VS Code/Copilot, sem navegador nem Docker próprio):** o agente `sdd` roda `pnpm turbo run typecheck|lint|test --filter=@lista-tarefas/contracts --filter=@lista-tarefas/api --filter=@lista-tarefas/web` (as suítes de `specs/sdd.json`), nunca `pnpm build`, `pnpm dev`, Playwright nem `test:e2e*`/`test:qa`/`test:telas`. Os testes da API rodam num banco só do card (`sdd_<card>_test`, via `TEST_DATABASE_URL`) no container `lista-tarefas-db`; a porta dele é descoberta com `docker port lista-tarefas-db 5432/tcp` e vai como `POSTGRES_PORT` em todo comando (os scripts assumem 5432 sem a variável, e essa porta pode ser de outro projeto). O typecheck do web roda `tsc --noEmit` direto, sem `next typegen`. O que depende de layout é critério `(visual)`, conferido pelo desenvolvedor no localhost.
- Em máquina nova, instale Chromium com `pnpm --filter @lista-tarefas/e2e exec playwright install chromium`.

Não execute Playwright de aceite isoladamente: o Turbo precisa compilar contracts, API e web antes de subir os servidores.

## Convenções

- TypeScript estrito e módulos ESM; imports relativos no backend usam extensão `.js`.
- API: controllers fazem o mapeamento HTTP; regra e validação ficam nos services. Use exceções Nest para erros HTTP.
- API: o `SessaoGuard` é global, então rota nova nasce protegida; só `@Publica()` a libera (health, cadastro e entrar). Todo service de dados recebe o `userId` da sessão (`@SessaoAtual()`), nunca do corpo, da URL ou da query, e filtra toda leitura e escrita por ele; recurso de outra conta responde 404, igual a inexistente.
- Web: componentes por feature, hooks para estado/IO, mensagens de erro visíveis e controles acessíveis (`label`, `role`, estados ARIA).
- CSS web: `globals.css` só com tokens, base e o compartilhado entre domínios (`.icon-button`, `.empty-state`, `.loading-*`, `.skeleton-row`); o CSS de um componente de `components/` fica ao lado dele (`components/menu-button.css`, `components/estado-de-erro.css` com `.load-error` e `.update-error`, importados pelo `.tsx`; o `estado-de-erro.css` é importado por `components/ui/alert.tsx` e precisa vir depois do `todos.css` por causa do `.todo-error`, então a ordem de import importa) e começa com `@reference "tailwindcss/theme.css";` como o dos domínios; um domínio nunca define seletor de outro nem importa o CSS de outro; o CSS de cada domínio fica em `domains/<d>/<d>.css`, importado pelo próprio domínio e começando com `@reference "tailwindcss/theme.css";` (sem a diretiva o Tailwind não processa o arquivo e as alternativas `@supports` de `color-mix` somem do build), com `./globals.css` antes de `./providers` no `layout.tsx` (cascata sem camada, vale a ordem); blocos de toque (`pointer: coarse`) vêm depois das bases.
- Compartilhe tipos de request/response via `@lista-tarefas/contracts`; valide entradas em runtime na API.
- Mantenha nomes e mensagens de interface em português. Use testes próximos à unidade em `src/` e testes HTTP em `test/`.

## Projetos relacionados

Nenhum: o repositório não depende de outro. O repositório `tag-sdd` ao lado guarda as skills e os agentes do fluxo SDD, mas não é dependência do código.

## Padrões atuais a não replicar sem necessidade

- A lista vive no PostgreSQL: não guarde tarefas em memória nem estado mutável global na API. Mudou o schema? `pnpm db:migrate` e commite a migração; o cliente Prisma (`src/generated`) é gerado por `prisma generate` (postinstall e tarefa `generate` do Turbo), nunca editado.
- Não coloque validação de domínio no controller nem confie apenas na validação do navegador.
- Não rode Playwright diretamente sem builds recentes; use os scripts da raiz via Turbo.
- Ao mudar comportamento da UI, prefira testar resultados acessíveis e observáveis em vez de detalhes internos do hook.

## Design

Antes de criar ou mudar UI, leia `DESIGN.md` (regras visuais e de interação, cada uma com o motivo).

## Next.js

Antes de alterar código web, siga também `apps/web/AGENTS.md`: esta versão do Next exige consultar a documentação instalada em `node_modules/next/dist/docs/`.
