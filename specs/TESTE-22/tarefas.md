# Tarefas: TESTE-22

## Mapa
- Tocar: `packages/contracts/src/todo.ts` (e `index.ts`); `apps/api/src/todos/todos.controller.ts` e `todos.service.ts`; `apps/web/src/domains/todos/` (`todos-panel.tsx`, `dados/todos-api.ts`, `dados/todos-cache.ts`, `dados/use-todo-actions.ts`, `dados/use-todos.ts`, `aviso/use-notice.ts`, `aviso/todo-notice.tsx`, componente novo em `tarefa/limpar-concluidas.tsx`, `todos.css`); `DESIGN.md`.
- Exemplo: exclusão (`remove` do service, `removeTodo` e `applyDelete`, `tarefa/delete-confirm.tsx`) e o aviso de `aviso/`; leitura travada como em `criar/new-todo-form.tsx` (`useModoLeitura`).
- Testes atuais: `apps/api/test/todos.e2e-spec.ts`, `modo-leitura.e2e-spec.ts` (tabela de escritas: a rota nova entra nela); `tests/desfazer-exclusao.test.tsx`, `tests/modo-leitura.test.tsx`; jornada `apps/e2e/tests/jornada-tarefas.spec.ts`.
- Focados: `pnpm --filter @lista-tarefas/api test`; `pnpm --filter @lista-tarefas/web test limpar-concluidas`; `pnpm test:e2e jornada-tarefas`.
- Verificação (isolamento por cópia): todo comando roda por `node ~/.claude/skills/sdd-spec/sdd-copia.mjs executar specs/TESTE-22 -- <comando>` com `WEB_PORT=3100 API_PORT=3101 POSTGRES_PORT=5433` (o env já vem do `estado.json`); nunca build fora da cópia.

## 1. Contrato e API

- [x] 1.1 Em `packages/contracts/src/todo.ts`, criar `clearCompletedSchema` (`ids`: 1 a 500 inteiros positivos), `ClearCompletedInput` e `ClearCompletedResponse` (`{ removed: Todo[] }`) e publicar por `index.ts`
- [x] 1.2 `TodosService.clearCompleted(userId, input)`: valida com o schema (400 com mensagem), apaga logicamente só as da conta com `done` e sem `deletedAt` numa transação, devolve as removidas
- [x] 1.3 Rota `POST /api/todos/clear-completed` (`@HttpCode(200)`) no controller, antes das rotas com `:id`, com `userId` da sessão
- [x] 1.4 Teste do CA-1: remove só as concluídas pedidas e devolve `removed` em `apps/api/test/limpar-concluidas.e2e-spec.ts › "CA-1: remove só as concluídas pedidas"` — falhou sem a mudança
- [x] 1.5 Teste do CA-2: ignora outra conta, id inexistente e tarefa reaberta em `apps/api/test/limpar-concluidas.e2e-spec.ts › "CA-2: ignora o que não é da conta, não existe ou foi reaberto"` — falhou sem a mudança
- [x] 1.6 Teste do CA-3: corpo inválido responde 400 sem apagar, em `apps/api/test/limpar-concluidas.e2e-spec.ts › "CA-3: recusa corpo inválido"` — falhou sem a mudança
- [x] 1.7 Teste do CA-4: acrescentar a rota à tabela de escritas de `apps/api/test/modo-leitura.e2e-spec.ts` e provar o 402 sem mudança no banco, em `› "CA-4: modo leitura barra a limpeza das concluídas"` — falhou sem a mudança

## 2. Dados no web

- [x] 2.1 `clearCompletedRequest(ids)` em `dados/todos-api.ts` (mesmo tratamento de erro do `deleteTodoRequest`, mensagem de falha própria) e `applyDeleteMany` em `dados/todos-cache.ts` (lista do período, faixa de dias, `['todos','all']` e as sessões de apagadas)
- [x] 2.2 `clearCompleted(ids)` em `dados/use-todo-actions.ts`, repassado por `use-todos.ts`, com trava contra pedido duplo
- [x] 2.3 Aviso `kind: 'cleared'` com a contagem em `aviso/use-notice.ts` e o texto no `aviso/todo-notice.tsx` (singular e plural, sem Desfazer)

## 3. Tela

- [x] 3.1 Componente `tarefa/limpar-concluidas.tsx`: botão "Limpar concluídas" e confirmação inline "Limpar N tarefas concluídas?" (foco em "Cancelar", Esc cancela, "Limpando…" no envio, `role="alert"` no erro), desabilitado com `useModoLeitura()`
- [x] 3.2 Ligar no `todos-panel.tsx`, na linha de "Minha lista", só no Dia e na Semana, calculado sobre `filteredTodos` concluídas, ausente em carregando e erro; foco no campo "Nova tarefa" depois de limpar
- [x] 3.3 CSS em `todos.css` (botão fantasma à direita, 44 px no toque, desabilitado em `--color-muted` com `not-allowed`, sem `opacity`) e regra nova no `DESIGN.md` com o motivo

## 4. Testes de tela

- [x] 4.1 Teste do CA-5: sem tarefas ou sem concluídas não há botão, em `apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-5: sem concluídas o botão não existe"` — falhou sem a mudança
- [x] 4.2 Teste do CA-6: aparece no Dia e na Semana com concluída; não no Mês, na busca nem com filtro que as esconde, em `limpar-concluidas.test.tsx › "CA-6: aparece só quando há concluída à vista"` — falhou sem a mudança
- [x] 4.3 Teste do CA-7: abre a confirmação com a contagem e o foco em Cancelar; Cancelar e Esc fecham sem pedido e devolvem o foco, em `limpar-concluidas.test.tsx › "CA-7: confirma antes de apagar e cancela sem pedido"` — falhou sem a mudança
- [x] 4.4 Teste do CA-8: confirmar manda os ids à vista, tira só as concluídas, mostra o aviso (plural e singular) e foca o campo, em `limpar-concluidas.test.tsx › "CA-8: limpa as concluídas e avisa quantas saíram"` — falhou sem a mudança
- [x] 4.5 Teste do CA-9: clique duplo em confirmar faz um pedido e mostra "Limpando…", em `limpar-concluidas.test.tsx › "CA-9: confirmar duas vezes faz um pedido só"` — falhou sem a mudança
- [x] 4.6 Teste do CA-10: falha mantém as tarefas e a confirmação com `role="alert"` e a nova tentativa funciona, em `limpar-concluidas.test.tsx › "CA-10: falha ao limpar mantém as tarefas e permite tentar de novo"` — falhou sem a mudança
- [x] 4.7 Teste do CA-11: sem botão enquanto carrega e com erro de carga, em `limpar-concluidas.test.tsx › "CA-11: sem botão carregando nem com erro de carga"` — falhou sem a mudança
- [x] 4.8 Teste do CA-12: em leitura o botão está desabilitado e o clique não faz pedido, em `limpar-concluidas.test.tsx › "CA-12: em leitura o botão fica desabilitado"` (conta de `renderEmLeitura`) — falhou sem a mudança
- [x] 4.9 Jornada e2e: estender `jornada-tarefas.spec.ts` com os passos "conclui duas tarefas", "limpa as concluídas e confirma", "o aviso diz quantas saíram" e "recarrega e só as pendentes continuam" (CA-13) — falhou sem a mudança
- [x] 4.10 Rodar os grupos 1 a 4 focados (API, web e jornada) pela cópia

## 5. Ajuste: dar destaque ao botão "Limpar concluídas"

Pedido do desenvolvedor (localhost): "não achei nenhum botão de limpar"; o botão cinza estava colado na contagem "1 tarefa".

- [x] 5.1 Em `todos.css` e no `limpar-concluidas.tsx` (CA-14): botão com texto na cor normal e borda fina, afastado da contagem, 44 px no toque; desabilitado em `--color-muted` com `not-allowed`, sem `opacity`; nenhum teste de comportamento (CA-5 a CA-12) muda
- [x] 5.2 Atualizar a regra do botão no `DESIGN.md` (marcada `<!-- TESTE-22 -->`) com o novo motivo: texto cinza solto ao lado da contagem passou despercebido
- [x] 5.3 Rodar os testes de `limpar-concluidas.test.tsx` e a verificação do grupo pela cópia
