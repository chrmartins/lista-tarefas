## Mapa
- Tocar: `apps/web/src/domains/kanban/**` (novo: `index.ts`, `kanban.css`, `dados/{kanban-api,use-board}.ts`, `quadro/{kanban-board,lane}.tsx`, `raia/new-lane-form.tsx`, `tests/*.test.tsx`); `apps/web/src/app/kanban/page.tsx`; `apps/web/src/domains/estrutura.test.ts` (inclui `domains/kanban`); `apps/e2e/tests/jornada-kanban.spec.ts` e `layout-navegacao.spec.ts` (rolagem do quadro em 375 px); `DESIGN.md` (regras do quadro).
- Exemplo: `domains/todos/dados/{todos-api,use-todos}.ts` (fetch + TanStack Query otimista), `domains/todos/criar/new-todo-form.tsx` e `use-new-todo-form.ts` (campo, duplo envio), `domains/todos/index.ts`; estados `.empty-state`, `.loading-area`, `.skeleton-row`, `.load-error` do `globals.css` (01); `components/ui/{button,input,alert}.tsx`; `components/menu-button.tsx`.
- Testes atuais: `domains/todos/tests/todos-estados-e-animacoes.test.tsx` e `todos-cache.test.tsx` (padrão de mock de `fetch`), `domains/estrutura.test.ts`, `src/test-utils.tsx` (`render` com `Providers`).
- Next: `apps/web/node_modules/next/dist/docs/01-app/` antes de codar (client components, `page.tsx`).
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e` (com `pnpm db:up`).

## 1. Dados

- [x] 1.1 `dados/kanban-api.ts`: `fetchBoard`, `createLane` com `fetch('/api/kanban…')` e tratamento de erro (mensagem do servidor ou genérica); sem `react`
- [x] 1.2 `dados/use-board.ts`: consulta `['kanban','board']`, `createLane` otimista com id temporário e retorno ao estado anterior
- [x] 1.3 Teste do CA-9: `tests/quadro-raias.test.tsx`, `fetch` recusa com 400, 409 e rede: a raia some, o texto volta ao campo, `role="alert"` com a mensagem — falhou sem a mudança, em cada um dos três erros

## 2. Quadro

- [x] 2.1 `quadro/kanban-board.tsx` e `quadro/lane.tsx` (região com `aria-labelledby`, `ul` de cartões) com carregando, erro com "Tentar de novo", raia vazia; `index.ts` exporta `KanbanBoard`; `app/kanban/page.tsx` o usa
- [x] 2.2 `kanban.css` com o layout (raias lado a lado, `scroll-snap` no celular, `overflow-x` no quadro e não na página), usando os tokens e as classes compartilhadas da 01
- [x] 2.3 Teste do CA-1: componente, `fetch` com o quadro padrão: três regiões nomeadas, ordem, contagens e cartões na ordem — falhou sem a mudança
- [x] 2.4 Teste do CA-2: componente, `fetch` pendente: `role="status"` e nenhuma raia — falhou sem a mudança
- [x] 2.5 Teste do CA-3: componente, falha e depois sucesso ao ativar "Tentar de novo" — falhou sem a mudança
- [x] 2.6 Teste do CA-4: componente, raia vazia mostra "Nenhum cartão" e contagem 0 — falhou sem a mudança
- [x] 2.7 Teste do CA-11: componente, `getByRole('region', { name })`, `getAllByRole('list')` e `listitem`, e a contagem na descrição ou no nome — falhou sem a mudança

## 3. Criar raia

- [x] 3.1 `raia/new-lane-form.tsx`: coluna "Nova raia" que vira campo (Enter cria, Esc cancela, `maxLength` 50, trava de envio duplo), desabilitada com o motivo à vista no limite
- [x] 3.2 Teste do CA-6: componente, nome válido aparado aparece no fim e vai ao servidor — falhou sem a mudança
- [x] 3.3 Teste do CA-7: componente, vazio e espaços: erro visível, nenhum `POST` — falhou sem a mudança, em vazio e em só espaços
- [x] 3.4 Teste do CA-8: componente, 10 raias: botão desabilitado e o motivo no texto da tela — falhou sem a mudança
- [x] 3.5 Teste do CA-10: componente, Enter duplo e clique duplo: um `POST` só — falhou sem a mudança

## 4. Jornada e estrutura

- [x] 4.1 Teste do CA-1 e CA-6 (e2e): em `jornada-kanban.spec.ts`, passos "abre o Kanban e vê as três raias" e "cria uma raia com nome único, recarrega e ela continua no fim" (cria só se houver menos de 10 raias) — falhou sem a mudança
- [x] 4.2 Teste do CA-5 (e2e): em `layout-navegacao.spec.ts`, 375 px com o quadro de três raias: `scrollWidth` da página igual à largura da janela, o quadro com `scrollWidth` maior que o `clientWidth`, e um gesto de toque (CDP `Input.dispatchTouchEvent` ou `scrollLeft` por teclado/rolagem de mouse com `deltaX`) move só o quadro — falhou sem a mudança
- [x] 4.3 `estrutura.test.ts`: a regra de tamanho dos arquivos vale também para `domains/kanban/`; falha se achar zero arquivos
- [x] 4.4 `DESIGN.md`: regras do quadro (largura da raia, rolagem raia a raia, "Nova raia", limite visível) com o motivo

- [x] Conferir (P11): `kanban.css` sem hex solto (só `var(--color-*)`); `css.test.ts` continua passando sem aumentar a contagem de hex

## 5. Ajuste: foco ao fechar "Nova raia" e esqueleto com a forma do quadro
- [x] 5.1 Teste do CA-13 (componente): foco volta ao botão "+ Nova raia" ao fechar por Esc, por "Cancelar" e depois de criar (três testes) — falhou sem a mudança, nos três
- [x] 5.2 Teste do CA-14 (componente): no carregamento, três blocos de raia (`data-slot`/papel acessível à escolha) e nenhuma linha de esqueleto da lista; "Carregando o quadro…" presente para leitor de tela. — falhou sem a mudança
- [x] 5.3 Corrigir o foco e trocar o esqueleto (largura da raia, `var(--color-surface)`, raio 6 px, só tokens; sem animação nova); medir a caixa dos blocos contra a raia real em teste e2e ou de componente com CSS
- [x] 5.4 Atualizar o `DESIGN.md` (seção Quadro Kanban); rodar lint, tipos, Vitest do web (`css.test.ts` incluso) e e2e (`WEB_PORT=3100 API_PORT=3101`)

## 6. Ajuste: raias esticadas na largura do quadro
- [x] 6.1 Teste e2e do CA-15 a 1280 px com 3 raias: mesma largura nas três e borda direita da última a no máx. 1 px da borda direita do botão "+ Novo cartão"; ver falhar antes da mudança — falhou sem a mudança
- [x] 6.2 Teste e2e do CA-15 com 10 raias: cada raia com 20rem (320 px) e o quadro rola na horizontal (`scrollWidth > clientWidth`), página sem rolagem de lado; ver falhar/conferir antes da mudança — o teste já passava antes (guarda do limite de 20rem e da rolagem); a mudança não o quebra
- [x] 6.3 Teste do CA-15 para o esqueleto de carregamento (mesma regra de largura) e conferir que a 375 px nada muda (largura da raia e encaixe no início) — falhou sem a mudança (esqueleto); a 375 px já passava antes e segue igual
- [x] 6.4 Mudar `kanban.css`: raia e esqueleto com `flex: 1 1 0` e `min-width: min(20rem, 85vw)`, sem largura máxima; medir a agenda contra a base, que não pode mudar — só `kanban.css` mudou (nenhum CSS compartilhado), então a agenda não foi medida contra a base
- [x] 6.5 Atualizar a seção "Quadro Kanban" do `DESIGN.md` (largura da raia e do esqueleto); rodar lint, tipos, Vitest do web (`css.test.ts` incluso) e os e2e ligados (`WEB_PORT=3100 API_PORT=3101`, `TURBO_FORCE=true` depois de mexer em CSS)
