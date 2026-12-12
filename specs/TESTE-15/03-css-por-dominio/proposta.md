# CSS por domínio: `globals.css` só com o compartilhado

Card: TESTE-15
Base: 9df0987be85f2dcf681e4b234494238a62a57773
Tipo: refatoração
Aprovação visual: não

## Contexto

`globals.css` tem 2.334 linhas: tokens (`@theme`, `:root`), base (reset, foco, `.page-shell`, `.hero`, `[data-status]`) e, da linha 196 (`.todos-card`) até o fim, todo o CSS das tarefas, incluindo o arrasto. Com o Kanban vindo, o CSS de cada domínio precisa viver no domínio. É a spec 03, a última: só dá para montar o `todos.css` com os componentes já no lugar (01), e a ordem das regras é o risco: o CSS é sem camada e a cascata decide por posição, como mostrou o TESTE-14 (o bloco `@media (pointer: coarse)` perdia para a base que vinha depois).

## O que muda

- `globals.css` fica com: camadas e `@import` do Tailwind, `@theme`, `:root`, `*`/`html`/`body`, `@layer base`, `touch-action`, foco, `.page-shell`, `.hero` e `[data-status]` (linhas 1-195).
- Todo o resto (da linha 196 em diante) vai para `apps/web/src/domains/todos/todos.css`, **copiado em bloco, na mesma ordem**, sem reescrever regra (nem os `@media`, nem o arrasto, nem os blocos de toque).
- `layout.tsx` passa a importar `./globals.css` **antes** de `./providers` (hoje vem depois). O próprio domínio importa o seu `todos.css` (no componente ou no `index.ts`); como `providers` importa o domínio, o CSS do domínio entra depois do global. `app/` não importa o `todos.css` (só o `index.ts` do domínio, regra da 01).
- Conferido na doc do Next 16 instalada (`01-app/01-getting-started/11-css.md`, "Ordering and Merging"): a ordem do CSS no build segue a ordem dos imports no código, inclusive o CSS importado por componentes; em dev pode diferir, por isso a conferência é no `next build`. O único import de CSS hoje é o `./globals.css` do `layout.tsx` (a fonte `next/font` não passa por import de CSS), então inverter a ordem não altera nenhum outro CSS.
- `app/css.test.ts` passa a ler os dois arquivos: o `DRAG_HOOKS` aponta para `todos.css` e a contagem de hex (`BASE_LOOSE_HEX = 8`) e o limite de `font-weight` valem para a soma dos dois.

## Fora do escopo

- Reescrever, juntar, reordenar ou "limpar" regras; trocar para CSS Modules ou camadas; mover o CSS do menu para `components/` (fica no `todos.css`; dívida para quando o Kanban usar o menu).
- Layout, Kanban, rotas, API, qualquer mudança visual.

## Critérios de aceite

- **CA-1** Dado o CSS dividido, quando se roda o Vitest do web, então passam todos os testes, incluindo `css.test.ts` ajustado só no caminho, sem afrouxar nenhuma expectativa.
- **CA-2** Dado o build novo, quando se roda o Playwright, então `acessibilidade`, `alvos-de-toque` (a prova da ordem do bloco de toque, do TESTE-14), `layout-formularios`, `jornada-agenda`, `jornada-tarefas` e `pagina-inicial` passam sem mudança.
- **CA-3** Dado `todos.css` e `globals.css`, quando o teste lê os dois, então nenhum seletor removido (`.todo-delete-button`) aparece em nenhum deles nem no TSX, e todo o CSS do arrasto (`@keyframes drag-chip-lift`, reduced-motion, cada gancho de `DRAG_HOOKS`) está no `todos.css` e citado no código nos novos caminhos (existente `CA-3: não guarda seletor removido…`, só o caminho muda).
- **CA-4** Dado `todos.css` e `globals.css`, quando o teste conta, então os hex soltos somados não passam de 8 e nenhum `font-weight` passa de 600 (existente `CA-4: não tem mais hex soltos…`, lendo os dois arquivos).
- **CA-5** Dado `globals.css`, quando o teste procura, então ele não contém seletor de classe de tarefa (`.todo-`, `.day-strip`, `.week-`, `.month-`, `.agenda`, `.menu`…) e `layout.tsx` importa `./globals.css` antes de `./providers` e de qualquer domínio (acréscimo: é o que mantém a ordem de cascata).
- **CA-6** Dado o mesmo estado em mouse (1280 px) e em toque (375 e 320 px), quando se compara a base do card (`9df0987`) com a entrega no `next build`, então tamanho, posição e estilo dos elementos não diferem (registrado em `## Comparação com a base` do `tarefas.md`; conferido também pelo desenvolvedor no localhost) (visual)
- **CA-7** Dado o CSS de um domínio (`domains/*/*.css`), quando o Vitest do web lê o arquivo, então ele começa com `@reference "tailwindcss/theme.css";`, para o Tailwind processá-lo e manter as alternativas `@supports` de `color-mix` no build

## Decisões do desenvolvedor

- `globals.css` só com tokens, base e compartilhado; regras das tarefas no CSS do domínio; ordem preservada e aparência igual medida contra a base do card, no desktop e no celular, com mouse e toque (card).
- Respostas: o CSS do menu fica no `todos.css`; o domínio importa o seu próprio CSS e o `layout.tsx` põe `globals.css` antes de `providers` (em vez de importar o `todos.css` no layout); demais respostas valem como na 01.

- Ajuste (reabertura, 2026-12-12): o `todos.css` não passa pelo Tailwind (`@tailwindcss/postcss` só age em arquivo com diretiva), então 8 regras saíram do build sem as alternativas `@supports (color: color-mix(in lab, red, red))` (`.todo-error`, hover do checkbox de `.todo-item`, `.skeleton-row i` e `b`, `.todo-edit-actions button.todo-confirm-delete`, `.todo-list > .todo-item + .todo-item`, `.search-results > li + li`, `.todo-item[data-dragging="true"]`). Em Safari < 16.2 e Chrome < 111 bordas e cores somem. Decisão: todo CSS de domínio começa com `@reference "tailwindcss/theme.css";`; teste em `css.test.ts` exige isso; comparação com a base refeita também pelo CSS gerado (`cssText` de `document.styleSheets`); convenção atualizada no `AGENTS.md`, na skill `web-next` e no `DESIGN.md`.

## Decisões tomadas sem consulta

- O CSS do menu (`.menu*`) e dos selos fica no `todos.css` na posição que já tinha; mover para `components/` mudaria a ordem relativa.
- `[data-status]` (status da API, do `health`) fica no `globals.css`, no lugar em que está.
