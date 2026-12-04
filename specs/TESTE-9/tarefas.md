# Tarefas — poder excluir uma tarefa

## Mapa
- Tocar: `apps/api/src/todos/todos.controller.ts` e `todos.service.ts` (DELETE), `apps/web/src/features/todos/{use-todos.ts,todo-details.tsx,todos-panel.tsx}`, `apps/web/src/app/globals.css` (botão e confirmação), `DESIGN.md`, `.github/skills/api-nest/SKILL.md` se a rota nova pedir.
- Exemplo: `update` do service (validação do id, P2025 e id > 2147483647 viram 404) e `PATCH` do controller; no web, o aviso "Descartar alterações?" (`role="alertdialog"`, foco em Continuar editando) em `todo-details.tsx` e `updateTodo` (trava `updatingRef`, sessões) em `use-todos.ts`.
- Cache: `Session` ganha `deleted: Set<number>`; filtre-o em `stillInRange`/`mergeWithSession`/os dois `structuralSharing` e no `allSession`; `setQueryData` roda o `structuralSharing`, então só tirar do array não basta (aprendizado do TESTE-7). Limpe também `updated`/`unqueried` de todas as sessões.
- Testes atuais: `apps/api/test/todos.e2e-spec.ts`, `banco-indisponivel.e2e-spec.ts`, `apps/api/src/todos/todos.service.spec.ts`; web `detalhes-leitura.test.tsx` (mock de fetch com `api(...)` no padrão de `detalhes-edicao.test.tsx`), `todos-cache.test.tsx`, `todos-race.test.tsx`, `todos-completion.test.tsx`; e2e `apps/e2e/tests/jornada-agenda.spec.ts` (passos do painel de Detalhes).
- Cuidados: o título da tarefa é texto direto do `<li>`; sem `@testing-library/user-event` (Esc via `fireEvent.keyDown`); testes de componente que contam `fetch` passam por `withoutWeekStrip`. Banco no ar (`pnpm db:up`); com 3000/3001 ocupadas use `WEB_PORT=3100 API_PORT=3101`.
- Focados: `pnpm --filter @lista-tarefas/api exec vitest run`; `pnpm --filter @lista-tarefas/web exec vitest run src/features/todos`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. API

- [x] 1.1 `TodosService.remove(id)`: mesma validação de id do `update` (400 `id deve ser um inteiro positivo`; id > 2147483647 vira 404), `prisma.todo.delete`, `P2025` vira 404 `Tarefa não encontrada`
- [x] 1.2 `@Delete(':id')` no controller com `@HttpCode(204)` e retorno `Promise<void>`
- [x] 1.3 Teste do CA-1: `DELETE` remove só a tarefa pedida, 204 sem corpo, GET confere e o próximo POST não reaproveita o id (`todos.e2e-spec.ts`)
- [x] 1.4 Teste do CA-2: ids inválidos dão 400 e nada some (`todos.e2e-spec.ts`)
- [x] 1.5 Teste do CA-3: inexistente, acima de 2147483647 e segundo DELETE da mesma dão 404 e nada some (`todos.e2e-spec.ts`; `todos.service.spec.ts` para a regra do service)
- [x] 1.6 Teste do CA-4: com o banco fora, `DELETE` responde 503 (`banco-indisponivel.e2e-spec.ts`)

## 2. Cache e hook do web

- [x] 2.1 `Session.deleted` e filtro nos merges (`stillInRange`, `mergeWithSession`, os dois `structuralSharing`, `allSession`)
- [x] 2.2 `removeTodo(id, onError?)` em `useTodos`: DELETE com trava por id (`updatingIds`), 404 vira sucesso, 4xx usa o `message`, o resto `Não foi possível excluir a tarefa. Tente novamente.` (constante `DELETE_ERROR` exportada), e remoção de todos os caches e sessões
- [x] 2.3 Teste do CA-9: GET do dia em voo + exclusão não ressuscita a tarefa; some da Semana, do Mês e das atrasadas em cache sem GET extra (`todos-race.test.tsx`/`todos-cache.test.tsx`)

## 3. Painel de Detalhes

- [x] 3.1 Botão Excluir no rodapé em leitura (ausente em edição) e confirmação inline `alertdialog` "Excluir esta tarefa?" com Excluir e Cancelar; foco em Cancelar ao abrir; Esc e Cancelar fecham e devolvem o foco ao Excluir
- [x] 3.2 `todos-panel.tsx`: `onDelete` chama `removeTodo`; ao confirmar, fecha o painel, zera `openId` e a edição suja, chama `rememberPositions`, foca "Nova tarefa" e mostra `role="status"` "Tarefa excluída."; falha mostra o alerta dentro da confirmação, que fica aberta
- [x] 3.3 Teste do CA-5: Excluir abre a confirmação com foco em Cancelar sem DELETE; Cancelar e Esc fecham e mantêm a tarefa; em edição o botão não existe (`detalhes-leitura.test.tsx`)
- [x] 3.4 Teste do CA-6: confirmar envia um DELETE, a tarefa some da lista, da contagem da faixa e das atrasadas, o painel fecha, o foco vai ao campo e o aviso aparece (`detalhes-leitura.test.tsx`)
- [x] 3.5 Teste do CA-7: DELETE pendente desabilita confirmar, checkbox e importância; clique duplo envia um só (`detalhes-leitura.test.tsx`)
- [x] 3.6 Teste do CA-8: falha de rede, 500 e 4xx com mensagem mantêm a tarefa e mostram o alerta, com nova tentativa possível; 404 remove a tarefa como sucesso (`detalhes-leitura.test.tsx`)
- [x] 3.7 Estilo do Excluir e da confirmação em `globals.css` com tokens (sem hex solto), alvos de toque de 36 px e hover só em `(hover: hover)`; regra nova em `DESIGN.md`

## 4. Jornada e2e

- [x] 4.1 Jornada e2e: estender `jornada-agenda.spec.ts` com passos "com Detalhes aberto, clica na lixeira: a confirmação aparece no rodapé do painel", "cancela e a tarefa continua", "confirma: a tarefa some e o aviso aparece" e "recarrega e a tarefa continua excluída" (CA-1, CA-5, CA-6), com título único e `randomUUID()`

## 5. Ajuste: lixeira na linha

- [x] 5.1 Extrair a confirmação para `delete-confirm.tsx` (foco em Cancelar, Esc, alerta de erro, trava durante o DELETE) e usá-la no painel sem mudar o comportamento
- [x] 5.2 Lixeira nas ações da linha (só no Dia), ao lado do ícone de Detalhes, com `aria-label="Excluir <título>"`, desabilitada durante atualização; abre a confirmação abaixo da linha
- [x] 5.3 CSS: ícone fantasma sempre à vista, vermelho no hover; regra do `DESIGN.md` atualizada
- [x] 5.4 Teste do CA-11: lixeira abre a confirmação com foco em Cancelar sem DELETE; Cancelar e Esc devolvem o foco; confirmar exclui (`detalhes-leitura.test.tsx`)
- [x] 5.5 Jornada e2e: passo "exclui pela lixeira da linha" em `jornada-agenda.spec.ts` (CA-11)
