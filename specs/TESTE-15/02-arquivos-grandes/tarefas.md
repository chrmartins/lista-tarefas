## Mapa
- Tocar: `apps/web/src/domains/todos/dados/use-todos.ts` (vira 3 arquivos: `todos-api.ts`, `todos-cache.ts`, `use-todos.ts`, e `use-todo-actions.ts` se precisar), `apps/web/src/domains/estrutura.test.ts`.
- Exemplo: blocos já separados no arquivo: API (linhas ~6-135 e `patchTodo`/`matchesInput`), cache (`getSession`, `sessionQueryKey`, `applyRestore`, `sessionBounds`, `applyToCaches`, `mergeWithSession`), hooks (`useWeekTodos`, `useTodos` a partir de ~259).
- Testes atuais: `domains/todos/tests/todos-race.test.tsx`, `todos-cache.test.tsx`, `agenda-consulta`, `desfazer-exclusao`, `agenda-remanejar`, `todos-ajustes`, `componentes-ui`. Quem importa de `use-todos`: `use-new-todo-form`, `agenda-content`, `todos-panel`, `todos-cache.test`, `agenda-consulta.test`.
- Cuidado: `sessions` é um `WeakMap` de módulo; uma só instância (um só `todos-cache.ts`), senão cada arquivo teria sessões próprias.
- Focados: `pnpm --filter @lista-tarefas/web test -- todos-race todos-cache`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Separar

- [x] 1.1 Criar `dados/todos-api.ts` com as constantes, `isTodo`, o GET com tentativas, `readErrorMessage`, as chamadas POST/PATCH/DELETE/restore e as classes de erro (`git mv` do arquivo original para `use-todos.ts` fica; as funções saem dele)
- [x] 1.2 Criar `dados/todos-cache.ts` com `Session`, `getSession`, `sessionBounds`, `sessionQueryKey`, `applyToCaches`, `applyRestore`, `mergeWithSession`
- [x] 1.3 Deixar em `use-todos.ts` só os hooks e as ações (`addTodo`, `updateTodo`, `removeTodo`, `restoreTodo`); mover as ações para `use-todo-actions.ts` só se o arquivo passar de 250 linhas; reexportar o que os imports atuais usam
- [x] 1.4 Tirar `use-todos.ts` das isenções do limite de 250 linhas em `domains/estrutura.test.ts` (se couber); senão manter a isenção e registrar o motivo

## 2. Testes

- [x] 2.1 Teste do CA-1: o Vitest do web inteiro, sem mudar expectativa (`todos-race`, `todos-cache` e as demais) — suíte antiga reaproveitada; não se aplica "falhou sem a mudança" (205 passam)
- [x] 2.2 Teste do CA-2: Playwright (`jornada-tarefas`, `jornada-agenda`, `pagina-inicial`) sem mudança — suíte antiga reaproveitada; não se aplica "falhou sem a mudança" (50 passam com --repeat-each=2)
- [x] 2.3 Teste do CA-3: em `domains/estrutura.test.ts`, `todos-api.ts` e `todos-cache.ts` não importam `react`, e `todos-api.ts` não importa `@tanstack/react-query` — falhou sem a mudança (falhou com `react` no cache, `react` na api e TanStack na api)
- [x] 2.4 Teste do CA-4: o teste de tamanho do `estrutura.test.ts` cobre `dados/` sem a isenção de `use-todos.ts` — falhou sem a mudança (use-todos.ts inflado para 257 linhas quebra o teste)

## 3. Comparação com a base

- [x] 3.1 Comparar a aparência contra a base `9df0987` (sem teste automatizado): worktree temporário fora do repo (ex.: `git worktree add /tmp/sdd-base 9df0987`; apagar depois com `git worktree remove --force`), base e entrega no `next build`, mesma API simulada. Mouse a 1280 px; toque a 375 e 320 px; `getComputedStyle` e `boundingBox` em estados representativos do Dia, da Semana e do Mês, edição, confirmações de exclusão e o aviso "Descartar alterações?". Pode reaproveitar o script da spec 03 se já existir, mas esta spec registra a sua (não adiar para a 03). Registrar abaixo; esperado: nenhuma diferença (só mudou arquivo, nenhum CSS).

## Comparação com a base
- Base: 9df0987; larguras: 1280 (mouse), 375 e 320 (toque); estados: Dia, Dia com detalhes, edição, aviso "Descartar alterações?", confirmação de exclusão, Semana e Mês, com a mesma API simulada (`page.route`) e data fixa; 8 estados x 3 larguras, 2568 elementos medidos (`boundingBox` e `getComputedStyle`: cor, fundo, borda, raio, fonte, padding, margem, display, opacidade, sombra) em `next start` da base (worktree temporário, removido) e da entrega.
- Diferenças de tamanho ou posição: nenhuma (0 acima de 1 px).
- Diferenças de cor ou estilo: nenhuma.
