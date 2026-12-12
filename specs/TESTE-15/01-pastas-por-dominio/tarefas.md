## Mapa
- Tocar: `apps/web/src/features/**` → `apps/web/src/domains/**` (tabela abaixo), `apps/web/src/components/menu-button.tsx`, `apps/web/src/lib/dates.ts`, `app/page.tsx`, `app/providers.tsx`, `app/css.test.ts` (só os caminhos de `DRAG_HOOKS`), `src/test-utils.tsx`, `AGENTS.md`, `DESIGN.md`, `.github/skills/{web-next,acessibilidade,contratos-typescript,testes}/SKILL.md`.
- Exemplo: imports hoje relativos sem extensão (`'../../components/ui/button'`); o alias `@/*` já existe em `tsconfig.json` e `vitest.config.ts`, ainda sem uso nos features. Não há `vi.mock` de caminho nem `import()` dinâmico nos testes (conferido).
- Testes atuais: `apps/web/src/features/**/*.test.ts(x)` (25 em todos, 1 em health); e2e em `apps/e2e/tests/` (não citam `features/`).
- `health/api-status.test.tsx` importa `app/page` (HomePage): vira `@/app/page`.
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.
- Dependências entre arquivos: `todo-utils.ts` e `use-todos.ts` importam de `filter-store`; ao tirar as datas de `filter-store.tsx` para `lib/dates.ts`, os testes que fazem `import { localDate } from './filter-store'` (15) passam a `@/lib/dates`.

### Mapa arquivo → destino (`apps/web/src/`)

| Hoje (`features/todos/`) | Destino |
|---|---|
| todos-panel.tsx | domains/todos/todos-panel.tsx |
| (novo) | domains/todos/index.ts (exporta `TodosPanel`, `FilterProvider`) |
| agenda-bar, agenda-content, day-navigation, day-strip, month-calendar, week-grid (.tsx) | domains/todos/agenda/ |
| todo-item, todo-details, todo-details-edit, todo-details-read, delete-confirm, todo-discard-prompt, todo-art (.tsx); todo-draft, use-details-edit, use-details-state, use-todo-motion (.ts) | domains/todos/tarefa/ |
| new-todo-form.tsx, use-new-todo-form.ts | domains/todos/criar/ |
| search-results.tsx, use-todo-search.ts | domains/todos/busca/ |
| use-todo-drag.ts, todo-drag-chip.tsx | domains/todos/arrastar/ |
| todo-notice.tsx, use-notice.ts | domains/todos/aviso/ |
| use-todos.ts | domains/todos/dados/use-todos.ts |
| filter-store.tsx (menos as datas) | domains/todos/estado/filter-store.tsx |
| linkify.ts, todo-utils.ts (menos `MONTH_NAMES`/`formatPlannedDate`) | domains/todos/lib/ |
| menu-button.tsx | components/menu-button.tsx |
| datas de filter-store.tsx + `MONTH_NAMES`, `formatPlannedDate` | lib/dates.ts |
| linkify.test.ts | domains/todos/lib/linkify.test.ts |
| filter-store.test.tsx | domains/todos/estado/filter-store.test.tsx |
| estrutura.test.ts | domains/estrutura.test.ts |
| agenda-{atrasadas,consulta,criacao,faixa,filtros,importancia,mes,navegacao,remanejar,semana}.test.tsx, busca-tarefas, componentes-ui, desfazer-exclusao, detalhes-edicao, detalhes-leitura, menus, todos-{ajustes,cache,completion,estados-e-animacoes,panel,race}.test.tsx | domains/todos/tests/ |
| `features/health/{api-status.tsx, use-api-health.ts, api-status.test.tsx}` | domains/health/ + index.ts (exporta `ApiStatus`) |

## 1. Preparar

- [x] 1.1 Rodar o Vitest do web e o e2e na base e anotar o resultado (para provar que nada saiu do ar) — 200 testes do web e 25 e2e passavam na base (não se aplica "falhou sem a mudança")
- [x] 1.2 Criar `lib/dates.ts` com as funções de data (movidas de `filter-store.tsx` e `todo-utils.ts`) e `components/menu-button.tsx`, com `git mv` do que já existe; atualizar quem importa

## 2. Mover

- [x] 2.1 `git mv` dos arquivos de código de `features/todos/` para as subpastas da tabela, e dos testes (ao lado ou `tests/`), corrigindo imports (relativos dentro do domínio, `@/` para fora)
- [x] 2.2 `git mv` de `features/health/` para `domains/health/` com `index.ts`
- [x] 2.3 Criar `domains/todos/index.ts`; `app/page.tsx` e `app/providers.tsx` importam só dos `index.ts`; `test-utils.tsx` ajustado
- [x] 2.4 Ajustar `app/css.test.ts` só nos caminhos de `DRAG_HOOKS` (`features/todos/…` → `domains/todos/…`), sem tocar nas expectativas
- [x] 2.5 Conferir que `features/` não existe mais e que nenhum arquivo guarda o caminho antigo (`git grep "features/"` fora de `specs/`) (`git grep "features/"` fora de `specs/`: só o `globals.css`, que não tem o caminho; nenhum arquivo)

## 3. Testes

- [x] 3.1 Teste do CA-1: o Vitest do web inteiro, sem mudar expectativa nem nome de teste (só imports) — suíte antiga reaproveitada — suíte antiga reaproveitada: 200 testes antigos passam sem mudar expectativa; não se aplica "falhou sem a mudança"
- [x] 3.2 Teste do CA-2: Playwright (`acessibilidade`, `alvos-de-toque`, `jornada-agenda`, `jornada-tarefas`, `layout-formularios`, `pagina-inicial`) sem mudança — suíte antiga reaproveitada — suíte antiga reaproveitada: 25 e2e passam, jornadas também com `--repeat-each=2`; não se aplica "falhou sem a mudança"
- [x] 3.3 Teste do CA-3: `domains/estrutura.test.ts` lê `domains/todos/` recursivamente (`readdirSync` com `recursive`, sem testes), mesmos limites 300/150/250 e mesmas exceções; falhar se achar zero arquivos (acréscimo) — o teste é o `CA-3` antigo com glob recursivo, mesmos limites; falha se achar zero arquivos; não se aplica "falhou sem a mudança"
- [x] 3.4 Teste do CA-4: no mesmo arquivo, a mesma checagem do painel (regex dos imports por nome de arquivo) e dos 3 exports do arrasto, com `todo-drag-chip.tsx` importando de `'../arrastar/use-todo-drag'` conforme a nova pasta — o teste é o `CA-4` antigo; viu falhar com um import do painel em `use-notice.ts` — falhou sem a mudança
- [x] 3.5 Teste do CA-5: os imports de `app/*.tsx` para `domains/` terminam em `domains/<d>` ou `domains/<d>/index` (nenhum entra em subpasta) — falhou sem a mudança — falhou sem a mudança (import de `app/page.tsx` apontando para `@/domains/todos/todos-panel`)
- [x] 3.6 Teste do CA-6: função `violacoesDeFronteira(arquivos)` testada com entradas de exemplo (import de dentro do domínio, de `components/` para domínio, de `lib/` para domínio, de domínio A para dentro de B) e aplicada ao `src/` real — falhou sem a mudança — falhou sem a mudança (cada regra desligada quebra o teste de exemplos e o do código real)

## 4. Documentar

- [x] 4.1 `AGENTS.md` (Estrutura): onde fica cada coisa (`app/`, `domains/<d>/{subpastas,tests,lib,index.ts}`, `components/`, `lib/`), regra de importação (domínio importa de `components/`, `lib/` e de outro domínio só pelo `index.ts`; nada fora do domínio importa de dentro dele) e onde ficam os testes
- [x] 4.2 Skill `web-next`: trocar `features/<feature>/` pela convenção e corrigir "Referências e exemplo"; corrigir os caminhos em `acessibilidade`, `contratos-typescript`, `testes` e `DESIGN.md` (menu-button)

## 5. Comparação com a base

- [x] 5.1 Comparar a aparência contra a base `9df0987` (sem teste automatizado): worktree temporário fora do repo (ex.: `git worktree add /tmp/sdd-base 9df0987`; apagar depois com `git worktree remove --force`), base e entrega no `next build`, mesma API simulada. Mouse a 1280 px; toque a 375 e 320 px; `getComputedStyle` e `boundingBox` em estados representativos do Dia, da Semana e do Mês, edição, confirmações de exclusão e o aviso "Descartar alterações?". Pode reaproveitar o script da spec 03 se já existir, mas esta spec registra a sua (não adiar para a 03). Registrar abaixo; esperado: nenhuma diferença (só mudou pasta/arquivo, nenhum CSS).

## Comparação com a base
- Base: 9df0987 (worktree fora do repo, apagado); duas versões do web em `next start` (base e entrega) com a mesma API simulada por `page.route`; mouse 1280 e toque 375 e 320; 12 estados por largura: Dia, menu Filtros, Detalhes (curta, título longo, com descrição), edição, aviso "Descartar alterações?", exclusão pela linha e pelo painel, Semana, Semana com Detalhes e Mês. Cada elemento visível foi casado por ordem no DOM (caixa e 25 propriedades de estilo computado), 36 estados × 2 versões.
- Diferenças de tamanho ou posição: nenhuma (0 diferenças acima de 1 px em todos os estados e larguras; mesmo número de elementos e sem rolagem horizontal nova).
- Diferenças de cor ou estilo: nenhuma (cor, fundo, borda, raio, fonte, espaçamento, sombra e opacidade iguais).
