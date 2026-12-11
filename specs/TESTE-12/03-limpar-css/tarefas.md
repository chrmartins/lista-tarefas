## Mapa
- Tocar: `apps/web/src/app/globals.css`, `DESIGN.md`.
- Exemplo: blocos `.menu-button`, `.todo-row-delete`, `.todo-notice-action` e `.todo-discard` (candidatos principais, seção entre as linhas ~1230 e ~1850). **Não tocar** nas linhas ~2254-2417 (arrasto: `body[data-todo-dragging]`, `.todo-item[data-draggable|data-dragging]`, `[data-drop-target|over]`, `.todo-drag-chip*`, `@keyframes drag-chip-lift`, reduced-motion do arrasto).
- Testes atuais: todos de `apps/web/src/**` e e2e `acessibilidade.spec.ts` (mede contraste, foco, overflow, `prefers-reduced-motion`; lê classes `.todo-item`, `.todo-filters button`, `.add-button`, `.todos-card`, `.skeleton-row`).
- Cuidado: regras repetidas em `@media (pointer: coarse)` e `(hover: hover)` também; ordem de cascata importa (há blocos duplicados como `.day-strip`, `.todo-form-row`).
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Levantar

- [x] 1.1 Listar os seletores de `globals.css` cobertos por componentes da spec 02 e, para cada um, apontar a utilidade equivalente (no corpo do commit/evidências); os seletores do arrasto ficam de fora da lista de remoção — lista em `proposta.md` > Decisões tomadas sem consulta; só saiu declaração com valor idêntico ao da utilidade, provada por despejo do estilo computado antes/depois (0 diferenças em Dia, Semana, Mês, menus, detalhes, edição, confirmação, aviso e busca, mouse e toque, 1280 e 375 px)

## 2. Remover

- [x] 2.1 Remover regras de botões cobertos por `Button` (e seus `@media`)
- [x] 2.2 Remover regras de campos, checkbox e aviso/confirmação cobertas por `Input`/`Select`/`Textarea`/`Checkbox`/`Alert`
- [x] 2.3 Remover regras do menu cobertas por `MenuButton` + `Button`
- [x] 2.4 Atualizar `DESIGN.md` (componentes `ui/` e hex soltos)
- [x] 2.5 Rodar o Vitest do web

## 3. Testes

- [x] 3.1 Teste do CA-1: Vitest do web inteiro, sem mudar nenhum teste — suíte antiga reaproveitada, sem teste novo (não se aplica "falhou sem a mudança"); passou
- [x] 3.2 Teste do CA-2: Playwright (`acessibilidade`, `jornada-tarefas`, `jornada-agenda` incluindo os passos de arrasto, `pagina-inicial`) sem mudar nenhum teste — suíte antiga reaproveitada, sem teste novo (não se aplica "falhou sem a mudança"); passou
- [x] 3.3 Teste do CA-3: `css.test.ts` confere que nenhum seletor de classe removido é citado como estilo e que (ajustado na tarefa 4.1: a conferência de linhas saiu) a lista explícita de seletores do arrasto continua em `globals.css` e citada no código-fonte pelo mapeamento CSS ↔ TS/TSX (`body[data-todo-dragging` ↔ `todoDragging` em `use-todo-drag.ts`; `data-draggable`/`data-dragging` em `todo-item.tsx`; `data-drop-target`/`data-drop-over` em `day-strip.tsx` e `week-grid.tsx`; `todo-drag-chip`, `data-phase`, `data-has-target` em `todo-drag-chip.tsx`), sem depender do DOM renderizado — `apps/web/src/app/css.test.ts`; falhou sem a mudança (com o CSS da base: 2417 linhas e `.todo-delete-button`)
- [x] 3.4 Teste do CA-4: no mesmo arquivo, hex fora de `:root` não passam da contagem da base e sem `font-weight` > 600 — falhou sem a mudança (com um hex solto e `font-weight: 700` acrescentados o teste quebra)

## 4. Ajuste: css.test.ts sem contagem de linhas e prova de aparência contra a base

- [x] 4.1 Teste do CA-3: em `apps/web/src/app/css.test.ts`, remover `BASE_LINES` e a asserção `toBeLessThan(BASE_LINES)`; renomear o teste para "CA-3: não guarda seletor removido e mantém todo o CSS do arrasto citado no código", mantendo os seletores removidos e a lista protegida do arrasto (cada gancho no CSS e no código-fonte); o teste continua falhando com o CSS da base (`.todo-delete-button`) e com um seletor do arrasto removido — falhou sem a mudança
- [x] 4.2 Refazer a prova de aparência contra a base do card: com uma spec Playwright temporária (apagada depois), despejar `getComputedStyle` dos elementos de cada estado no commit `f5d189e` (worktree temporário via `git worktree add`, removido depois) e no working tree, e comparar. Estados: Dia, menus (Mês e ano, Filtros), detalhes, edição, formulário de nova tarefa, confirmação de exclusão, descarte, aviso e busca, em 1280 e 375 px. Reportar no `evidencias.md` as diferenças que sobrarem (as da regressão da spec 02, ajuste do grupo 4 dela, devem sumir); não corrigir nada fora disso sem pergunta
