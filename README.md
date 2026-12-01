# Lista de tarefas

Monorepo com Turborepo e workspaces do pnpm:

- `apps/api`: backend em NestJS (porta 3001, prefixo global `api`)
- `apps/web`: frontend em Next.js (porta 3000), ainda não criado
- `packages/contracts`: tipos TypeScript compartilhados (`Todo`, `CreateTodoInput`)

Projeto de teste do fluxo da squad de agentes. Veja as issues para o escopo e o contrato da API.

## Requisitos

- Node 22 (veja `.nvmrc`)
- pnpm 10 (a versão exata está em `packageManager` no `package.json`; com o Corepack, `corepack enable`)

## Como rodar

```bash
pnpm install
pnpm dev
```

| Serviço | Porta | URL                              |
| ------- | ----- | -------------------------------- |
| api     | 3001  | http://localhost:3001/api/health |
| web     | 3000  | http://localhost:3000 (a criar)  |

```bash
curl localhost:3001/api/health
# {"status":"ok"}
```

A porta da api pode ser trocada com a variável `API_PORT` (`API_PORT=4001 pnpm dev`). `PORT` também funciona como alternativa, mas só para a api (o `turbo` não a repassa ao web, que usa a porta 3000).

## Scripts (na raiz, todos via turbo)

| Comando          | O que faz                           |
| ---------------- | ----------------------------------- |
| `pnpm dev`       | Sobe os apps em modo de desenvolvimento |
| `pnpm build`     | Compila todos os pacotes            |
| `pnpm lint`      | Roda o oxlint                       |
| `pnpm typecheck` | Roda o `tsc --noEmit`               |
| `pnpm test`      | Roda os testes (vitest)             |

O CI (`.github/workflows/ci.yml`) roda lint, typecheck, test e build em todo pull request e em todo push na `main`.
