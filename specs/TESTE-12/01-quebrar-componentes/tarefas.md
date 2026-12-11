## Mapa
- Tocar: `apps/web/src/features/todos/todos-panel.tsx` (988 linhas), `todo-details.tsx` (263), `todo-details.tsx`, `delete-confirm.tsx` (só imports) e arquivos novos na mesma pasta (barra, busca, navegação, formulário, aviso, linha, ficha de arrasto, mês, semana, ilustração, módulos puros e hooks). `use-todo-drag.ts` não é quebrado.
- Exemplo: `day-strip.tsx` e `menu-button.tsx` (componente pequeno com props explícitas e comentário curto).
- Testes atuais: `apps/web/src/features/todos/*.test.tsx` (incl. `agenda-remanejar.test.tsx`; todos renderizam `TodosPanel` via `test-utils.tsx`); e2e em `apps/e2e/tests/` (`jornada-tarefas`, `jornada-agenda` (passos de arrasto, ~linhas 380-460), `acessibilidade`, `pagina-inicial`).
- Arrasto: o `<li>` da linha leva `data-draggable`, `data-dragging` e `onPointerDown`; dias de destino levam `data-drop-day`/`-target`/`-over`; a ficha usa `chipRef`/`chipBodyRef` do hook e `aria-hidden`. Nada disso muda de nome.
- Cuidado: `acessibilidade.spec.ts` lê `.todo-item`, `.todo-item input`, `.todo-form input`, `.todo-filters button`, `.add-button`, `.todos-card`, `.week-day`, `.month-day[data-today]`: classes e estrutura do DOM não mudam; o título é texto direto do `<li>` (DESIGN.md); ordem do HTML = ordem do Tab.
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e` (exige `pnpm db:up`).

## 1. Módulos puros

- [x] 1.1 Extrair para módulo sem React as funções puras de `todos-panel.tsx` e `todo-details.tsx` (formatação de data e contagem, `matchesFilter`, ordem por importância, células do mês, `Draft`/`draftOf`/`changesOf`); sem mudar o corpo delas
- [x] 1.2 Rodar o Vitest do web (CA-1)

## 2. Hooks

- [x] 2.1 Extrair o relógio do aviso (8 s, pausa por hover/foco, teto de 50 s) para um hook, mantendo os mesmos timers
- [x] 2.2 Extrair as animações (posições anteriores, FLIP, cancelar com movimento reduzido, ids entrando/saindo) para um hook
- [x] 2.3 Rodar o Vitest do web (CA-1; atenção a `todos-race`, `desfazer-exclusao`, `todos-estados-e-animacoes`)

## 3. Componentes

- [x] 3.1 `todo-details.tsx`: separar leitura, formulário de edição e aviso de descarte em arquivos próprios
- [x] 3.2 `todos-panel.tsx`: extrair a linha da tarefa (`TodoItem`) com os mesmos refs, classes e atributos
- [x] 3.3 Extrair a ficha de arrasto para `TodoDragChip` (mesmo DOM, classes `todo-drag-chip*`, `data-phase`, `data-has-target`, `aria-hidden`, `style` do transform) e passar `canDrag`, `draggingId` e `onPointerDown` à linha; `use-todo-drag.ts` fica como está
- [x] 3.4 Extrair barra da agenda (view switch, menu mês/ano, menu Filtros, campo de busca) e resultados da busca
- [x] 3.5 Extrair navegação (mês, semana, faixa do dia), formulário de nova tarefa e aviso de exclusão
- [x] 3.6 Extrair calendário do mês, grade da semana, ilustração e esqueleto de carregamento
- [x] 3.7 Teste do CA-1: rodar o Vitest do web inteiro, sem mudar nenhum teste, com atenção a `agenda-remanejar.test.tsx` — suíte antiga reaproveitada, sem teste novo (não se aplica "falhou sem a mudança"); passou
- [x] 3.8 Teste do CA-2: rodar `acessibilidade.spec.ts`, `jornada-tarefas.spec.ts`, `jornada-agenda.spec.ts` e `pagina-inicial.spec.ts` com portas alternativas, sem mudar nenhum teste (inclui os passos de arrasto de `jornada-agenda.spec.ts`) — suíte antiga reaproveitada, sem teste novo (não se aplica "falhou sem a mudança"); passou

## 4. Conferência de estrutura

- [x] 4.1 Teste do CA-3: `estrutura.test.ts` mede as linhas de `todos-panel.tsx` (≤ 300), `todo-details.tsx` (≤ 150) e dos demais arquivos de `features/todos` que não são `.test.*` nem `use-todos.ts` (≤ 250; `use-todo-drag.ts` excluído da medição) — falhou sem a mudança
- [x] 4.2 Teste do CA-4: no mesmo arquivo, nenhum `.tsx`/`.ts` de `features/todos` (fora testes e `todos-panel.tsx`) importa `./todos-panel` — falhou sem a mudança
