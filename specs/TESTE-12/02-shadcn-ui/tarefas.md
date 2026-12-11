## Mapa
- Tocar: `apps/web/src/components/ui/{button,input,select}.tsx` (variantes e tamanho), novos `checkbox.tsx`, `textarea.tsx`, `alert.tsx`; `features/todos/` (linha da tarefa, `todo-drag-chip`, barra, formulário, aviso, `todo-details*`, `delete-confirm.tsx`, `menu-button.tsx`) já quebrados pela spec 01.
- Exemplo: `components/ui/button.tsx` (cva + `cn` + `data-slot`, tokens `ui-*` do `@theme inline` de `globals.css`).
- Testes atuais: `features/todos/*.test.tsx` (`menus`, `desfazer-exclusao`, `detalhes-*`, `todos-completion`, `busca-tarefas`, `agenda-remanejar`); e2e `acessibilidade.spec.ts` (CA-11 mede contraste de `.todo-item input`, `.todo-filters button`, `.add-button`; CA-12 mede o Tab), `jornada-*.spec.ts`, `apps/e2e/tests/menus.ts`.
- Arrasto: leia `use-todo-drag.ts` (`handleItemPointerDown`, `isDragBlockedTarget`, `blockedClickOriginRef`) antes de trocar botões/checkbox/select da linha; o `<li>` mantém `onPointerDown`, `data-draggable`, `data-dragging`; `Button` sem `stopPropagation`/captura de ponteiro; `.todo-row-confirm` e `.todo-details` ficam no DOM.
- Cuidado: `globals.css` não está em camada e vence as utilidades do Tailwind: ao trocar, as classes antigas ficam no elemento (a spec 03 as remove); confira que a aparência não muda. Leia `DESIGN.md` e `apps/web/AGENTS.md` (docs do Next em `node_modules/next/dist/docs/`).
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e` (exige `pnpm db:up`).

## 1. Componentes de base

- [x] 1.1 `button.tsx`: variantes `ghost` e `destructive`, tamanho `icon`, foco em contorno caramelo e `:active` do `DESIGN.md`
- [x] 1.2 Criar `checkbox.tsx` (sobre `<input type="checkbox">` nativo, `data-slot="checkbox"`), `textarea.tsx` e `alert.tsx` (`data-slot="alert"`, papel via prop)
- [x] 1.3 `input.tsx`/`select.tsx`: aceitar os usos de busca, data e importância sem mudar o DOM nativo

## 2. Troca nas telas

- [x] 2.1 Botões de ação da linha, da navegação, da busca e do aviso viram `Button` (ghost/destructive/icon)
- [x] 2.2 Campos e seletores soltos (busca, data, importância, filtro, painel de edição, descrição) viram `Input`/`Select`/`Textarea`
- [x] 2.3 A caixa da tarefa vira `Checkbox`
- [x] 2.4 Aviso de exclusão, erros e as confirmações inline ("Excluir esta tarefa?", "Descartar alterações?") viram `Alert`, ainda inline e com os mesmos papéis
- [x] 2.5 `MenuButton`: gatilho em `Button` ghost e painel no estilo shadcn, mesmo comportamento
- [x] 2.6 Conferir que a linha segue arrastável: o `<li>` mantém `onPointerDown`/`data-draggable`/`data-dragging`, nenhum `Button`/`Checkbox`/`Alert` novo chama `stopPropagation`, `preventDefault` ou `setPointerCapture` no ponteiro, e `.todo-row-confirm`/`.todo-details` continuam nos mesmos contêineres
- [x] 2.7 Rodar o Vitest do web (CA-1)

## 3. Testes

- [x] 3.1 Teste do CA-1: Vitest do web inteiro, sem mudar nenhum teste — suíte antiga reaproveitada, sem teste novo (não se aplica "falhou sem a mudança"); passou
- [x] 3.2 Teste do CA-2: `acessibilidade`, `jornada-tarefas`, `jornada-agenda` (incluindo os passos de arrasto) e `pagina-inicial` no Playwright, sem mudar nenhum teste — suíte antiga reaproveitada, sem teste novo (não se aplica "falhou sem a mudança"); passou
- [x] 3.3 Teste do CA-3: componente (`componentes-ui.test.tsx`), os botões de ação listados têm `data-slot="button"` e os mesmos nomes — falhou sem a mudança
- [x] 3.4 Teste do CA-4: no mesmo arquivo, campos com `data-slot` `input`/`select`/`textarea`, tipos nativos e `aria-invalid`/`aria-describedby` preservados — falhou sem a mudança
- [x] 3.5 Teste do CA-5: o checkbox é `input[type=checkbox]` com `data-slot="checkbox"` dentro do `.todo-item`, nome acessível do título, Espaço alterna — falhou sem a mudança
- [x] 3.6 Teste do CA-6: papéis `status`/`alert`/`alertdialog` com `data-slot="alert"`, e nenhum elemento fora da confirmação fica `inert` ou `aria-hidden` — falhou sem a mudança
- [x] 3.7 Teste do CA-7: `menus.test.tsx` passa inalterado; confirmar que os gatilhos têm `data-slot="button"` — falhou sem a mudança
- [x] 3.8 Teste do CA-8: `agenda-remanejar.test.tsx` inalterado passa com os controles trocados; e o passo de arrasto de `jornada-agenda.spec.ts` (Dia e Semana) passa, sem mudar nenhuma expectativa; `detalhes-leitura.test.tsx`, `desfazer-exclusao.test.tsx` e os passos de Detalhes/lixeira do `jornada-agenda.spec.ts` provam que o clique nos dois botões segue funcionando (eles não bloqueiam arrasto hoje e isso não muda) — suíte antiga reaproveitada, sem teste novo (não se aplica "falhou sem a mudança"); passou
- [x] 3.9 Teste do CA-8 (novo, em `componentes-ui.test.tsx`, sem tocar `agenda-remanejar.test.tsx`): renderiza `<TodosPanel />` com `fetch` simulado e uma tarefa em 2026-01-01 (relógio fake em 01/01/2026, como em `agenda-remanejar.test.tsx`: `vi.useFakeTimers({ toFake: ['Date'] })` + `setSystemTime(new Date(2026, 0, 1, 12))`; `elementFromPoint` definido por `Object.defineProperty(document, 'elementFromPoint', …)` apontando para o botão do dia 02/01 da faixa «Faixa de dias»). Sobre o `combobox` «Importância de <título>» dispara `fireEvent.pointerDown(select, { pointerId: 1, button: 0, clientX: 20, clientY: 20, pointerType: 'mouse' })`, depois `fireEvent.pointerMove(window, { pointerId: 1, clientX: 40, clientY: 35, … })` e outro `pointerMove(window, { clientX: 220, clientY: 60 })` (mesmos eventos do helper `dragAndDrop`), e confere `container.querySelector('.todo-drag-chip')` nulo, `data-dragging` ausente na linha e nenhum PATCH de `plannedDate` (o `fetch` não recebe `PATCH`); termina com `pointerUp(window, …)` e repete a conferência. Os helpers (`api`, `settle`, `setPointTarget`) são copiados para o arquivo novo, não importados, porque `agenda-remanejar.test.tsx` não os exporta — falhou sem a mudança

## 4. Ajuste: regressão visual dos campos e das confirmações

- [x] 4.1 `todo-details-edit.tsx`: passar `className="flex-none"` nos dois `Input` (Título e Data planejada)
- [x] 4.2 `new-todo-form.tsx`: passar `className="w-auto"` no `Input` de data e no `Select` de importância
- [x] 4.3 `delete-confirm.tsx` e `todo-discard-prompt.tsx`: passar `rounded-none` no `Alert` (conferido no localhost, CA-9 visual)
- [x] 4.4 Teste do CA-10: novo `apps/e2e/tests/layout-formularios.spec.ts` (Playwright, dados únicos, sem `waitForTimeout`), em 1280 e 375 px: abre o painel de edição de uma tarefa criada no teste e confere por `boundingBox()` que Título e Data planejada têm altura menor que 60 px; no formulário de nova tarefa confere que "Data planejada" e "Importância" têm o mesmo `y` (mesma linha) e `x` diferentes — falhou sem a mudança (sem as tarefas 4.1 e 4.2 o teste quebra)