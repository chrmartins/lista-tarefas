# Tarefas: campo de busca e resultados (TESTE-11 / 02)

## Mapa
- Tocar: `apps/web/src/features/todos/todos-panel.tsx` (campo na `.agenda-bar-end`, modo busca, `showFilters`, `openDay`/`pendingFocus`), `use-todo-search.ts` (novo), `apps/web/src/app/globals.css`, `DESIGN.md`, `apps/e2e/tests/jornada-agenda.spec.ts` (passos no fim) e `apps/e2e/tests/acessibilidade.spec.ts` (CA-12: parada nova no Tab).
- Exemplo: `use-todos.ts` (`readErrorMessage`, `fetchTodosBody`, `isTodo`); `menu-button.tsx` e o `MenuButton` de Filtros na barra; `filter-store.tsx` (`filter`, `priorityFilter`); aviso `role="status"`/`role="alert"` do `todos-panel.tsx`; `showDetailsInDay`/`openDay` para abrir o dia com foco.
- Testes atuais: `todos-panel.test.tsx`, `agenda-filtros.test.tsx`, `agenda-navegacao.test.tsx`, `menus.test.tsx`, `todos-race.test.tsx` (padrão de respostas fora de ordem e de `fetch` em voo), `desfazer-exclusao.test.tsx` (padrão de relógio falso e mock `api()`); helpers em `apps/web/src/test-utils.tsx` (`render`, `withoutWeekStrip`, `botaoFiltro`, `grupoFiltros`).
- Cuidados: a chave `['todos-search', ...]` não pode começar por `'todos'` como elemento (`applyRestore` e outros varrem `['todos']`); o `matchesFilter` da agenda continua filtrando só a agenda, nunca os resultados; relógio falso: `useFakeTimers({ toFake: ['setTimeout','clearTimeout'], shouldAdvanceTime: true })` e `await act(async () => {})` antes de `advanceTimersByTime` (aprendizado TESTE-10); `notifyManager.setScheduler(queueMicrotask)` com relógio falso (TESTE-3); jsdom não aplica `maxLength` com `fireEvent.change` (TESTE-7); sem `user-event`; no Playwright, `getByRole` e `exact: true` onde o nome for prefixo de outro.
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/features/todos`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`. Os testes e2e pedem `pnpm db:up` antes.

## 1. Hook de busca

- [x] 1.1 `use-todo-search.ts`: `SEARCH_ERROR`, `useTodoSearch({ texto, status, priority })` (texto aparado, espera de 300 ms só no texto, filtros e Enter imediatos, sem pedido para texto vazio, `retry: false`, `gcTime: 0`, `signal` no `fetch`, chave com os filtros, corpo validado por `todoSearchResponseSchema`); mapeia `Pendentes`/`Concluídas` para `pendentes`/`concluidas` e omite "Todas"; devolve `{ status: 'idle' | 'pending' | 'ready' | 'error', items, total, search() }`
- [x] 1.2 Teste do CA-1: em `busca-tarefas.test.tsx` (arquivo novo), um único GET `/api/todos/search?q=` 300 ms depois da última tecla com texto aparado e codificado, Enter envia na hora, "Buscando…" enquanto espera e consulta, vazio ou espaços não pedem nada e mantêm a agenda
- [x] 1.3 Teste do CA-6: GET de "ab" e de "abc" (e de um mesmo texto com o filtro trocado) em voo e resolvidos fora de ordem; a lista final é a do mais novo, o pedido antigo recebe o abort e a resposta atrasada não muda a tela

## 2. Tela

- [x] 2.1 `todos-panel.tsx`: campo "Buscar tarefas" na `.agenda-bar-end` depois do "Filtros" (label `sr-only`, `maxLength` 200, texto cortado também no `onChange`), "×" "Limpar busca" quando há texto, Enter envia, Esc limpa e mantém o foco
- [x] 2.2 Modo busca: com texto aparado não vazio, esconde nav (faixa/calendário), formulário e "Minha lista"; mostra "Buscando…", a lista `Resultados da busca` (botão por linha: título, data `dd/mm/aaaa`, importância em texto com ▲ para Alta, "Concluída"), o vazio "Nenhuma tarefa encontrada para «texto»" (com a dica quando há filtro ativo) e o `role="alert"` do erro com o texto mantido; nenhum `matchesFilter` sobre os resultados
- [x] 2.3 Filtros e contador: o menu Filtros (com `Filtros N`) fica à vista em todo o modo busca e seus valores alimentam `useTodoSearch`; contador `N resultados`/`1 resultado`/`mostrando 50 de N` sobre o `total` do servidor
- [x] 2.4 Sair da busca: Dia/Semana/Mês e o menu "Mês e ano" limpam o campo; "×" e Esc limpam e voltam à agenda da mesma visão e do mesmo dia; resposta tardia não reabre resultados
- [x] 2.5 Abrir um resultado: `setView('Dia')`, `setDate(plannedDate)`, limpa o campo e `pendingFocus` no checkbox da tarefa
- [x] 2.6 CSS em `globals.css` com tokens (campo fantasma, "×", linhas dos resultados, contador, dica; 16 px e alvos de 36 px no toque; barra quebrando em linha própria no celular; hover só em `(hover: hover) and (pointer: fine)`; nada em `order` nem `display: contents`) e a regra da busca e dos filtros do servidor no `DESIGN.md`

## 3. Testes de componente

- [x] 3.1 Teste do CA-2: com a resposta `{ items, total }` mockada, uma linha por tarefa na ordem da API com título, data, importância em texto e "Concluída"; sem checkbox, Detalhes, lixeira nem seletor de importância; a faixa de dias, o formulário e "Minha lista" somem (`busca-tarefas.test.tsx`)
- [x] 3.2 Teste do CA-3: escolher Pendentes, depois Alta, depois "Todas" envia GETs com `status=pendentes`, `priority=alta` e sem os parâmetros; a lista mostra exatamente o que o mock devolveu (o cliente não refiltra: o mock devolve itens que o filtro esconderia na agenda); com zero resultados o menu Filtros continua à vista, a dica aparece e remover o filtro refaz o pedido
- [x] 3.3 Teste do CA-4: `1 resultado`, `3 resultados`, total com separador de milhar pt-BR, `mostrando 50 de 53` (e com o filtro aplicado, `mostrando 50 de N` com o total do mock filtrado)
- [x] 3.4 Teste do CA-5: busca sem correspondência mostra "Nenhuma tarefa encontrada para «texto»" (texto aparado); GET 500, 400 e erro de rede mostram o `alert` e mantêm o texto; Enter, mudar o texto e mudar o filtro fazem novo pedido e o alerta some com a lista nova
- [x] 3.5 Teste do CA-7: "×", Esc e a troca de visão/mês limpam o campo e voltam a agenda (mesma visão e dia no "×" e no Esc; visão escolhida nos outros); o foco fica no campo no "×" e no Esc; uma resposta em voo que chega depois não reabre os resultados
- [x] 3.6 Teste do CA-8: de Semana e de Mês, clicar no resultado de outro dia abre a visão Dia nessa data, o campo fica vazio e o foco está no checkbox da tarefa
- [x] 3.7 Ajustar o teste de Tab de `apps/e2e/tests/acessibilidade.spec.ts` (CA-12): parada no campo "Buscar tarefas" depois do menu Filtros e antes de "Semana anterior" (só esse trecho; registrar em "Decisões tomadas sem consulta" se mudar mais)

## 4. Jornada e2e

- [x] 4.1 Jornada e2e: estender `apps/e2e/tests/jornada-agenda.spec.ts` com passos "cria duas tarefas pela API numa data distante, uma com acento (`Ação <uuid>`) e importância alta, outra baixa", "digita `acao <uuid>` no campo Buscar tarefas e vê o resultado com a data e '2 resultados'", "filtra por importância Alta e vê só uma, '1 resultado'", "busca um texto inexistente e vê 'Nenhuma tarefa encontrada'", "clica no resultado e a visão Dia abre na data com a tarefa e o campo vazio", "digita de novo, aperta Esc e a agenda volta" (CA-1, CA-2, CA-3, CA-4, CA-5, CA-7, CA-8)
