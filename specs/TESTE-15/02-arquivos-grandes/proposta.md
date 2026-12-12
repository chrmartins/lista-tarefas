# Arquivos grandes: `use-todos.ts` em API, cache e ações

Card: TESTE-15
Base: 9df0987be85f2dcf681e4b234494238a62a57773
Tipo: refatoração
Aprovação visual: não

## Contexto

`use-todos.ts` tem 529 linhas e mistura três coisas: a chamada à API (GET com novas tentativas, POST/PATCH/DELETE/restore, validação `isTodo`, mensagens de erro), o cache (sessões por data, `applyToCaches`, `applyRestore`, `mergeWithSession`) e as ações do hook (`addTodo`, `updateTodo`, `removeTodo`, `restoreTodo`). A 01 já colocou o arquivo em `domains/todos/dados/`; aqui ele é separado, sem mudar o que o hook devolve. É a spec 02 porque depende dos arquivos já no lugar (01) e vem antes do CSS (03), que não toca nisto.

## O que muda

- `dados/todos-api.ts`: constantes de URL e de erro, `isTodo`, `fetchTodosBody` (com `RETRY_DELAYS_MS`), `readErrorMessage`, `postTodo`, `patchTodo`, `deleteTodoRequest`, `restoreTodoRequest` e as classes de erro. Sem React nem TanStack Query.
- `dados/todos-cache.ts`: `Session`, `getSession`, `sessionBounds`, `sessionQueryKey`, `applyToCaches`, `applyRestore`, `mergeWithSession`. Só `QueryClient`, sem React.
- `dados/use-todos.ts`: `useTodos`, `useWeekTodos` e as ações; se ficar acima de 250 linhas, as ações vão para `dados/use-todo-actions.ts`.
- `use-todos.ts` reexporta o que os testes e o painel já importam (`TODOS_URL`, mensagens de erro, `TodosStatus`, `useTodos`, `useWeekTodos`), para os imports não mudarem.
- `estrutura.test.ts`: `use-todos.ts` sai da lista de arquivos isentos do limite de 250 linhas, se o resultado couber (limite só fica mais estrito, nunca mais frouxo).
- `use-todo-drag.ts` (398) e `todos-panel.tsx` (295): não se dividem (ver decisões).

## Fora do escopo

- Mudar o que o hook devolve, a ordem das chamadas, os tempos de nova tentativa, qualquer mensagem; trocar a biblioteca de cache.
- CSS (03), layout, Kanban, API.

## Critérios de aceite

- **CA-1** Dado o código dividido, quando se roda o Vitest do web, então passam sem mudar expectativa, em especial `todos-race.test.tsx` (corridas de carga e escrita, envio duplo) e `todos-cache.test.tsx` (cache entre dias), além de `agenda-consulta`, `desfazer-exclusao` e `agenda-remanejar` que exercitam reconciliação e restauração.
- **CA-2** Dado o build novo, quando se roda o Playwright, então `jornada-tarefas`, `jornada-agenda` e `pagina-inicial` passam sem mudança.
- **CA-3** Dado `dados/todos-api.ts` e `dados/todos-cache.ts`, quando o teste lê seus imports, então nenhum importa `react`, e `todos-api.ts` também não importa `@tanstack/react-query` (acréscimo: é o que torna a separação real).
- **CA-4** Dado `domains/todos/`, quando o teste mede os arquivos, então cada arquivo de `dados/` tem até 250 linhas (o limite existente do `estrutura.test.ts`, agora sem a isenção de `use-todos.ts`); o painel segue ≤ 300 e o hook de arrasto fica na exceção atual.

## Decisões do desenvolvedor

- Separar API, cache e ações sem mudar o que o hook devolve; dividir arrasto e painel só se houver partes independentes claras (card).
- Respostas: `use-todo-drag.ts` e `todos-panel.tsx` não se dividem; demais respostas (pastas, importação, `estrutura.test.ts`) valem como na 01.

## Decisões tomadas sem consulta

- Arrasto e painel não se dividem: `use-todo-drag.ts` é uma máquina de estados de um gesto só (ponteiro, ficha, alvo, cancelamento) e `estrutura.test.ts` exige seus 3 exports nele; `todos-panel.tsx` (295) está sob o limite de 300 e só orquestra hooks.
- Sem critério de lista de chaves do que o hook devolve: copiar a lista da base é fato do card e quebra no primeiro card que acrescentar um campo; `useWeekTodos` devolve uma lista, não um objeto; os tipos e a suíte do CA-1 já protegem os usos.
- `use-todos.ts` ficou com 117 linhas; as ações (`addTodo`, `updateTodo`, `removeTodo`, `restoreTodo`) foram para `use-todo-actions.ts` porque juntas passavam de 250. `todos-api.ts` ganhou `fetchTodos` (GET + validação, o corpo repetido dos três `queryFn`) e `todos-cache.ts` ganhou `applyDelete` (o laço de exclusão de `removeTodo`) para `sessions` ficar só no módulo de cache; o comportamento é o mesmo.
- As constantes de erro continuam exportadas por `use-todos.ts` (reexport) para não mexer em imports de testes.
