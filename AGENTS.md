# Contexto do repositório

## Visão geral

Monorepo pnpm/Turborepo para uma lista de tarefas. Node 22 (`.nvmrc`), pnpm 10.18.3, TypeScript 6. API NestJS 12, web Next.js 16 (App Router) e React 19; contratos TypeScript são compartilhados. A API guarda tarefas em memória. O navegador fala com o Next na porta 3000; rewrites encaminham `/api/*` à API na porta 3001.

## Estrutura

- `apps/api/src/`: módulos, controllers e services Nest; `apps/api/test/`: testes HTTP de aceite.
- `apps/web/src/app/`: rotas e layout Next; `apps/web/src/features/`: UI e hooks por funcionalidade.
- `apps/e2e/tests/`: testes Playwright contra web e API compilados.
- `packages/contracts/src/`: tipos compartilhados; publique novos tipos por `index.ts`.
- `.github/skills/`: guias reutilizáveis de implementação.
- `specs/<card>/`: especificações do fluxo SDD (ver a skill `sdd-spec`).

## Comandos

Todos abaixo rodam da raiz:

- Instalar: `pnpm install` (CI usa `pnpm install --frozen-lockfile`).
- Desenvolvimento: `pnpm dev`; API e web usam portas 3001 e 3000.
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
- Em máquina nova, instale Chromium com `pnpm --filter @lista-tarefas/e2e exec playwright install chromium`.

Não execute Playwright de aceite isoladamente: o Turbo precisa compilar contracts, API e web antes de subir os servidores.

## Convenções

- TypeScript estrito e módulos ESM; imports relativos no backend usam extensão `.js`.
- API: controllers fazem o mapeamento HTTP; regra e validação ficam nos services. Use exceções Nest para erros HTTP.
- Web: componentes por feature, hooks para estado/IO, mensagens de erro visíveis e controles acessíveis (`label`, `role`, estados ARIA).
- Compartilhe tipos de request/response via `@lista-tarefas/contracts`; valide entradas em runtime na API.
- Mantenha nomes e mensagens de interface em português. Use testes próximos à unidade em `src/` e testes HTTP em `test/`.

## Padrões atuais a não replicar sem necessidade

- A lista é armazenada em memória e reinicia com a API; não presuma persistência ou adicione estado mutável global.
- Não coloque validação de domínio no controller nem confie apenas na validação do navegador.
- Não rode Playwright diretamente sem builds recentes; use os scripts da raiz via Turbo.
- Ao mudar comportamento da UI, prefira testar resultados acessíveis e observáveis em vez de detalhes internos do hook.

## Next.js

Antes de alterar código web, siga também `apps/web/AGENTS.md`: esta versão do Next exige consultar a documentação instalada em `node_modules/next/dist/docs/`.
