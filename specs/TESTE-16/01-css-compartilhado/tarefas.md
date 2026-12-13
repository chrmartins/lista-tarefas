## Mapa
- Tocar: `apps/web/src/domains/todos/todos.css` (tira), `apps/web/src/app/globals.css` (recebe), `apps/web/src/components/menu-button.css` e `estado-de-erro.css` (novos; importados por `menu-button.tsx` e `ui/alert.tsx`), `apps/web/src/app/css.test.ts` (preparo + teste novo), `AGENTS.md`, `DESIGN.md`, `.github/skills/web-next/SKILL.md`.
- Exemplo: `domains/todos/index.ts` importa `./todos.css` primeiro; `app/layout.tsx` importa `./globals.css` antes de `./providers`. Linhas atuais no `todos.css`: `.icon-button` 53; `.empty-*` 771-830; `.loading-*`/`.skeleton-row` 840-900; `.menu*` 1498-1585; `[data-status="unavailable"]` ~765; `.view-switch` aparece duas vezes (152 e 1475, fica).
- Testes atuais: todo o Vitest do web (`domains/todos/tests/*`, `menus.test.tsx`, `css.test.ts` CA-3/4/5/7) e `apps/e2e/tests/*` (`acessibilidade` mede contraste e foco; `alvos-de-toque` mede caixas).
- Risco: `menu-button.css` importado por `menu-button.tsx` pode sair no build depois do `todos.css` (o index do domínio importa o CSS antes dos componentes); se a medição acusar, mude o destino ou a ordem de import até o CSS gerado bater.
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Preparar

- [x] 1.1 Rodar o Vitest do web e o e2e na base e anotar as contagens (prova de que nada saiu do ar) — base: web 207 testes (27 arquivos), e2e 25 passaram (38 de telas puladas)
- [x] 1.2 Para cada seletor movido, conferir no `todos.css` se há outra regra posterior ou anterior com o mesmo seletor (ex.: `.menu-button` e `.view-switch` dentro de blocos `@media`) e anotar a ordem a manter — `[data-status]` (padding-inline 0) vem antes do override `unavailable` e ambos vão juntos; `.todo-error` (margin) vem antes de `.load-error`/`.update-error` e a medição acusou 3,2 px se invertida (ver Comparação)

## 2. Mover

- [x] 2.1 Criar `components/menu-button.css` (com `@reference`) com `.menu*` e seus blocos de hover, toque e movimento reduzido, na mesma ordem relativa, e importá-lo em `menu-button.tsx`
- [x] 2.2 Mover `.icon-button`, `.empty-state`/`.empty-art*`, `.loading-*`, `.skeleton-row` e `@keyframes skeleton-pulse` para o `globals.css` e `.load-error`/`.update-error` para `components/estado-de-erro.css` (importado por `ui/alert.tsx`, depois do `.todo-error`), com os blocos `@media` que falam só deles
- [x] 2.3 Mover o override `[data-status="unavailable"]` (com o `[data-status]` de padding que vem antes dele) do `todos.css` para o fim do `globals.css`
- [x] 2.4 Ajustar `css.test.ts` só no preparo: `css` passa a somar `globals.css`, `todos.css` e `components/*.css`

## 3. Testes

- [x] 3.1 Teste do CA-1: rodar o Vitest do web inteiro, sem mudar expectativa nem nome — suíte antiga reaproveitada (209 = 207 + 2 novos, todos passam; a regra "falhou sem a mudança" não se aplica a suíte antiga)
- [x] 3.2 Teste do CA-2: rodar os seis Playwright existentes, sem mudança — suíte antiga reaproveitada (25 passam, 50 com `--repeat-each=2`; a regra "falhou sem a mudança" não se aplica a suíte antiga)
- [x] 3.3 Teste do CA-3: em `css.test.ts`, `it('CA-3: nenhum CSS de domínio define seletor compartilhado e cada um existe em um arquivo só', …)` lendo `domains/**/*.css` e `components/*.css` e `globals.css` — falhou sem a mudança (regra `.icon-button` e `.menu-panel .x` recolocadas no `todos.css`, `.load-error` duplicada: falha nas três)
- [x] 3.4 Teste do CA-4: em `css.test.ts`, teste novo `CA-4: todo CSS de components/ começa com @reference…` (o de `domains/` fica como está) — falhou sem a mudança (primeira linha do `menu-button.css` removida)

## 4. Documentar

- [x] 4.1 `AGENTS.md` (convenções de CSS), `DESIGN.md` (cabeçalho: onde ficam os tokens e o CSS compartilhado) e skill `web-next`: dizer onde mora o CSS compartilhado e que CSS de componente começa com `@reference`

## 5. Comparação com a base

- [x] 5.1 Medir a agenda contra a base do card (`git worktree add /tmp/sdd-base 51296c6…`, duas versões em portas alternativas, mesma API simulada, 375 e 1280 px, estados do CA-5), com controle (regra injetada de propósito) e registrar o resultado abaixo (CA-5)

## Comparação com a base
- Base: 51296c651f7752612e492818cf28858acf3c5904; larguras: 1280 (mouse), 375 e 320 (toque, `pointer: coarse`); 20 estados em cada: Dia (com tarefas, vazio, carregando, erro, menu Mês e ano, menu Filtros, filtro de importância, detalhes, confirmação de exclusão, busca, busca sem resultado), Semana (com tarefas, vazia, carregando, erro), Mês (com tarefas, vazio, menu Mês e ano, carregando, erro); 60 estados, 6.036 elementos comparados um a um (mesma API simulada, base em `next start` na 43000, versão nova na 43010).
- Diferenças de tamanho ou posição: nenhuma (acima de 1 px).
- Diferenças de estilo: nenhuma (todas as propriedades de `getComputedStyle` iguais). A 1ª medição acusou `.load-error` com `margin-top` 3,2 px menor nos estados de erro: o `.todo-error` (margin) do `todos.css` passou a vir depois do `.load-error` no `globals.css`; corrigido movendo `.load-error`/`.update-error` para `components/estado-de-erro.css`, importado por `ui/alert.tsx` (carrega depois do `todos.css`), e medido de novo.
- CSS gerado: igual (426 regras, mesmas regras e as mesmas alternativas `@supports`, comparadas como lista de `cssText` incluindo regras dentro de `@media`/`@supports`; só mudam de arquivo). Ordem da cascata conferida no `next build`: os dois chunks `.css` da página saem na mesma ordem (globals, depois domínio e componentes). Controle: com uma regra injetada de propósito (`.menu-panel` com padding e `.empty-art` com margem) a mesma medição acusou 27 posições, 149 estilos e 6 regras de CSS.

## 6. Revisão 1
- [x] 6.1 Corrigir `AGENTS.md`, `DESIGN.md` e `.github/skills/web-next/SKILL.md`: `.load-error` e `.update-error` ficam em `components/estado-de-erro.css` (importado por `ui/alert.tsx`, depois do `todos.css`), não no `globals.css`; dizer que a ordem de import importa por causa do `.todo-error`
