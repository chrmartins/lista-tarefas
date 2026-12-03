# Evidências: TESTE-1

Rodada de revisão: 1

| Critério | Teste (arquivo › nome) | Situação |
|---|---|---|
| CA-1 | apps/api/test/todos.e2e-spec.ts › "CA-1: conclui uma tarefa pendente e o GET posterior mantém a conclusão" | provado |
| CA-2 | apps/api/test/todos.e2e-spec.ts › "CA-2: reabre uma tarefa concluída e o GET posterior mantém o estado pendente" | provado |
| CA-3 | apps/api/test/todos.e2e-spec.ts › "CA-3: rejeita done ausente ou não booleano sem alterar o estado" | provado |
| CA-4 | apps/api/test/todos.e2e-spec.ts › "CA-4: rejeita identificadores inválidos ou não positivos sem alterar tarefas" | provado |
| CA-5 | apps/api/test/todos.e2e-spec.ts › "CA-5: retorna 404 para identificador positivo inexistente sem alterar tarefas" | provado |
| CA-6 | apps/web/src/features/todos/todos-completion.test.tsx › "CA-6: marca e desmarca a caixa após cada confirmação da API" | provado |
| CA-7 | apps/web/src/features/todos/todos-completion.test.tsx › "CA-7: filtra tarefas na ordem de criação e indica o filtro selecionado de forma acessível" | provado |
| CA-8 | apps/web/src/features/todos/todos-completion.test.tsx › "CA-8: confirmação move tarefas entre filtros sem mudar as demais" | provado |
| CA-9 | apps/web/src/features/todos/todos-completion.test.tsx › "CA-9: recusa HTTP e falha de rede preservam estado, mostram erro e desabilitam durante cada atualização" | provado |

Jornada Playwright solicitada: apps/e2e/tests/todos.spec.ts › "cria e conclui tarefa que aparece em Concluídas e não em Pendentes" — verificada; cria tarefa, confirma resposta PATCH 200, testa o estado concluído e confirma que ela não aparece em Pendentes.
