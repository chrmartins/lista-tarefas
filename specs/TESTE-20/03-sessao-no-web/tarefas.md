## Mapa
- Tocar: `apps/web/src/proxy.ts`, `lib/{api-fetch,retorno}.ts` (novos), todos os `fetch(` de `domains/{todos,kanban,mural}`, `domains/conta/` (hook da sessão, menu), `app/{app-shell.tsx,globals.css}`, `apps/e2e/tests/` (fixture de conta e imports), `DESIGN.md`.
- Ler antes: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`.
- Exemplo: `components/menu-button.tsx` (`floating`). A gaveta usa `transform`: confira no navegador que o painel `position: fixed` não sai do lugar.
- Testes atuais: `app/app-shell*.test.tsx` (o menu faz um GET a mais), `layout-navegacao.spec.ts` (ordem do Tab e foco na gaveta podem ganhar uma parada), `layout-agenda-carregar.spec.ts` (usa `browser.newContext`: precisa do `storageState`). E2E da sessão: `sessao.spec.ts` e `layout-menu-da-conta.spec.ts`. `conta.css` carrega antes do `todos.css` (vem pelo `app-shell`).
- Focados: `pnpm --filter @lista-tarefas/web test`; `POSTGRES_PORT=5433 pnpm test:e2e`.

## 1. Preparo dos e2e

- [x] 1.1 `tests/conta.ts`: `test` estendido com uma conta nova por teste (criada pela API, `x-forwarded-for` único) e `storageState` para `page` e `request`
- [x] 1.2 Trocar o import nos testes e2e existentes (inclui `telas.spec.ts` e as jornadas), mudando só o preparo

## 2. Proteção e 401

- [x] 2.1 `lib/retorno.ts` (destino interno seguro) e `proxy.ts` (sem cookie vai a `/entrar?volta=`; com cookie, `/entrar` e `/cadastro` vão a `/tarefas`; `api` e estáticos fora)
- [x] 2.2 `lib/api-fetch.ts` e troca das chamadas nos domínios, sem mudar os argumentos do `fetch`
- [x] 2.3 Formulários da spec 02 voltam ao destino e repassam o `volta` nos links
- [x] 2.4 Teste do CA-3: tabela de destinos aceitos e recusados — falhou sem a mudança
- [x] 2.5 Teste do CA-5: um 401 em cada domínio navega uma vez, o 401 do login não navega e `estrutura.test.ts` recusa `fetch` direto em `domains/` — falhou sem a mudança

## 3. Menu e sair

- [x] 3.1 Hook da sessão e menu da conta, na barra lateral via `index.ts`
- [x] 3.2 `DESIGN.md`: regras do menu da conta e da sessão
- [x] 3.3 Teste do CA-8: componente com relógio falso, antes do vencimento ("Grátis até") e depois ("Período grátis encerrado em"); e2e a 1280 e 375 px com o painel inteiro e clicável (`elementFromPoint`) — falhou sem a mudança
- [x] 3.4 Teste do CA-10: pendente desabilitado e falha com mensagem — falhou sem a mudança
- [x] 3.5 Teste do CA-11: `eu` pendente e com 500 — falhou sem a mudança

## 4. Jornada

- [x] 4.1 Teste do CA-1: e2e das cinco rotas sem sessão e unitário do proxy — falhou sem a mudança
- [x] 4.2 Jornada e2e: recarregar, sair, voltar no navegador, pedir `/mural` sem sessão, entrar e cair no `/mural`, ver a tarefa em `/tarefas` (CA-2, CA-7, CA-9)
- [x] 4.3 Teste do CA-4: e2e logado em `/entrar` e `/cadastro` — falhou sem a mudança
- [x] 4.4 Teste do CA-6: e2e com cookie inventado, e sessão encerrada por fora durante o uso — falhou sem a mudança
