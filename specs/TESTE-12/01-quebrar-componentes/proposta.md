# Quebrar todos-panel.tsx e todo-details.tsx em componentes menores

Card: TESTE-12
Base: f5d189e2a51add09f53e74da3c316d54b94fb7c3
Tipo: refatoração
Aprovação visual: não

## Contexto

`apps/web/src/features/todos/todos-panel.tsx` tem 988 linhas (base `f5d189e`, já com o arrasto do PR #42) e mistura barra da agenda, busca, navegação de dia/semana/mês, formulário de nova tarefa, aviso de exclusão, linha da tarefa, grade da semana, calendário do mês, animações e a ligação com o arrasto (ficha, atributos da linha e dos dias de destino). `use-todo-drag.ts` (398 linhas) já é um hook separado. `todo-details.tsx` (263 linhas) mistura leitura, formulário de edição e aviso de descarte. É a primeira das três entregas do card (1 quebrar, 2 shadcn/ui, 3 limpar CSS); cada uma é uma spec porque troca uma camada diferente e, se algo quebrar, se sabe qual foi.

## O que muda

- `todos-panel.tsx` vira o orquestrador: estado compartilhado (abertura de detalhes, exclusão, aviso, animações, foco pendente) e a composição das partes.
- Componentes novos em `apps/web/src/features/todos/`, um por responsabilidade: barra da agenda (Dia/Semana/Mês, menu de mês/ano, menu Filtros, campo de busca), resultados da busca, navegação (mês, semana, faixa do dia), formulário de nova tarefa, aviso de exclusão (Desfazer), linha da tarefa (`TodoItem`), calendário do mês, grade da semana, ilustração e esqueleto de carregamento.
- Funções puras (`formatPlannedDate`, `formatCount`, `matchesFilter`, ordem por importância, `monthCells`) saem para um módulo próprio, sem React.
- Hooks para o que hoje são `useEffect`/refs soltos: relógio do aviso (8 s, pausa, teto de 50 s) e animações de movimento/entrada/saída.
- `todo-details.tsx` vira o contêiner; ganham arquivo próprio a leitura (descrição, links, rodapé), o formulário de edição e o aviso "Descartar alterações?"; rascunho (`Draft`, `changesOf`) vai para módulo puro.
- **Arrasto (entra no escopo):** `use-todo-drag.ts` continua como hook separado, sem ser quebrado nem absorvido (só pode mudar import, se necessário). A ficha de arrasto (`todo-drag-chip`, hoje inline no fim do painel) vira componente próprio (`TodoDragChip`), que recebe `dragChip` e os refs `chipRef`/`chipBodyRef` por props; a linha da tarefa (`TodoItem`) recebe por props `canDrag`, `draggingId`/`isDragging` e `onPointerDown` (o `handleItemPointerDown` do hook) e mantém `data-draggable`, `data-dragging` e `onPointerDown` no `<li>`; os componentes da faixa de dias e da grade da semana que hoje levam `data-drop-day`, `data-drop-target` e `data-drop-over` continuam levando, vindos de props. O painel só chama `useTodoDrag` e repassa o que ele devolve.
- Nenhum comportamento, texto, classe CSS, ordem do HTML ou ordem do Tab muda.

## Fora do escopo

- Quebrar ou mudar `use-todo-drag.ts` (regras de limiar, bloqueio de alvos, animações do arrasto).
- Trocar controles por shadcn/ui (spec 02) e mexer em `globals.css` (spec 03).
- `use-todos.ts` (529 linhas), `filter-store.tsx`, `use-todo-search.ts`: fora do card.
- Mudar nomes de classes CSS, `aria-*`, textos ou a estrutura do DOM que os testes leem.
- Telas `antes/`/`depois/` (o desenvolvedor não pediu).

## Critérios de aceite

- **CA-1** Dado o código da base sem nenhuma alteração nos testes, quando roda o Vitest do web (`pnpm --filter @lista-tarefas/web test`), então todos os testes de `apps/web/src/**/*.test.{ts,tsx}` passam sem mudar nenhuma expectativa (agenda-*.test.tsx, **em especial `agenda-remanejar.test.tsx` (ficha com destino ao vivo, Esc/soltar fora cancela, atrasada para hoje, Semana entre colunas, ignora toque/campos/edição suja/PATCH em voo, erro do servidor)**, busca-tarefas, desfazer-exclusao, detalhes-edicao, detalhes-leitura, menus, todos-*.test.tsx, filter-store, linkify, api-status).
- **CA-2** Dado o build compilado, quando roda o Playwright (`pnpm test:acceptance:e2e`), então `jornada-tarefas.spec.ts`, `jornada-agenda.spec.ts`, `pagina-inicial.spec.ts` e `acessibilidade.spec.ts` passam sem mudar nenhuma expectativa (incluindo **o passo "no Dia, arrasta uma tarefa até outro dia da faixa…" e o da Semana ("na Semana, arrasta uma tarefa de uma coluna para outra…") do `jornada-agenda.spec.ts`, em que a ficha de arrasto aparece com o destino ao vivo e a tarefa persiste ao recarregar**, "CA-12: opera formulário, filtros e conclusão por teclado" e "CA-3: mantém título longo e controles utilizáveis sem overflow").
- **CA-3** Dado `todos-panel.tsx` e `todo-details.tsx` depois da quebra, quando se mede o tamanho dos arquivos de `features/todos`, então `todos-panel.tsx` tem no máximo 300 linhas (de 988), `todo-details.tsx` no máximo 150 (de 263) e nenhum outro arquivo novo passa de 250; `use-todo-drag.ts` fica de fora da medição e continua com 398 linhas (acréscimo)
- **CA-4** Dado qualquer componente novo em `features/todos`, quando se leem os imports, então nenhum deles importa `todos-panel.tsx` (sem dependência circular; só `app/page.tsx` e os testes importam o painel); `use-todo-drag.ts` continua exportando `useTodoDrag`, `formatDropTargetLabel` e `isDragBlockedTarget`, e a ficha o importa de lá (acréscimo)

## Decisões do desenvolvedor

- Refatoração em três partes, sem mudar comportamento; a suíte atual tem que passar sem mudar o que ela espera (card).

## Decisões tomadas sem consulta

- Divido o card em três specs (01 quebrar, 02 shadcn/ui, 03 limpar CSS): a regra do fluxo é uma spec por camada trocada, e a ordem importa (CSS só sai depois dos componentes novos).
- O estado do arrasto fica no `useTodoDrag` (não sobe nem desce); o painel liga o hook e passa o que ele devolve por props.
- O estado que várias partes tocam (`openId`, `rowDeleteId`, `leave`, `notice`, `pendingFocus`, refs de posição) continua no `TodosPanel` e desce por props/callbacks; não vira store nova, para não mudar a ordem das atualizações que os testes de corrida observam.
- Limites 300/150/250 aceitos pelo desenvolvedor.
- Nos testes antigos nada muda (nem o preparo); se algum precisar de mudança de preparo, registrar aqui.
- CA-3 e CA-4 são o único teste novo da spec (`estrutura.test.ts`, lê os arquivos com `node:fs`): o card pede "componentes menores" e sem um limite medido a quebra não é verificável. Os limites (300/150/250) o desenvolvedor aceitou; com o painel em 988 linhas (e não 915), reavaliei o de 300: a ficha (~20 linhas) e os atributos da linha saem para componentes próprios e o painel só fica com a chamada de `useTodoDrag` (~15 linhas) e `isDropTargetDay`, então o limite se mantém; se faltar, o implementador extrai mais (ex.: o bloco de visões) em vez de subir o limite.
- `pnpm lint`, `typecheck` e `build` passando é verificação final do implementador, não critério.
- Estrutura escolhida (implementador): `TodoItem` recebe um objeto `ctx` com o que é igual em todas as linhas (refs, ids abertos e callbacks), mais `canDrag`/`isDragging` por props; `useDetailsEdit` guarda a edição inline e `useDetailsState` os detalhes abertos e o foco pendente; o formulário de nova tarefa mantém o `useForm` no painel via `useNewTodoForm` (o rascunho sobrevive à visão Mês, como antes); o corpo da agenda saiu para `AgendaContent` para o painel ficar em 295 linhas.
- `SaveResult` passou para `todo-draft.ts` (re-exportado por `todo-details.tsx`), para `delete-confirm.tsx` não importar o contêiner; só mudou import. Nenhum teste antigo foi alterado.
