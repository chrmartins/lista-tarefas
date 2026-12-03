# Evidências: descrição da tarefa na API e PATCH de edição

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/todos.e2e-spec.ts › "CA-1: POST guarda a descrição aparada e omite a chave quando vazia ou ausente" | provado |
| CA-1 | integração | apps/api/test/todos.e2e-spec.ts › "CA-1: POST recusa 50.001 caracteres e não texto com 400, sem consumir id nem criar tarefa" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: PATCH aplica um campo ou os quatro e o GET confere" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: PATCH segue as regras da criação para título, data e prioridade" | provado |
| CA-3 | integração | apps/api/test/todos.e2e-spec.ts › "CA-3: PATCH com descrição vazia ou só espaços remove a chave; com texto substitui" | provado |
| CA-4 | integração | apps/api/test/todos.e2e-spec.ts › "CA-4: PATCH inválido devolve 400 com a mensagem do campo e não altera nada" | provado |
| CA-4 | unitário | apps/api/src/todos/todos.service.spec.ts › "CA-4: update com campo inválido não altera os campos válidos do mesmo corpo" | provado |
| CA-5 | integração | apps/api/test/todos.e2e-spec.ts › "CA-5: PATCH { done } sozinho alterna a conclusão e { done, title } é recusado" (mais os testes de PATCH já existentes, sem expectativa alterada no git diff) | provado |
| CA-6 | unitário | packages/contracts/src/todo.test.ts › "CA-6: descriptionSchema apara, limita a 50.000 e transforma vazio em ausente" | provado |
| CA-6 | unitário | packages/contracts/src/todo.test.ts › "CA-6: criação aceita description opcional e recusa não texto ou 50.001" | provado |
| CA-6 | unitário | packages/contracts/src/todo.test.ts › "CA-6: updateTodoSchema aceita qualquer combinação não vazia de campos de edição" | provado |
| CA-6 | unitário | packages/contracts/src/todo.test.ts › "CA-6: updateTodoSchema recusa %j" (it.each) | provado |

Observações: a parte de tipos do CA-6 (`Todo`, `UpdateTodoInput`, `CreateTodoInput` com `description?`) é conferida pelo typecheck (inferência do zod e `Todo.description?`), sem teste dedicado. Nenhuma expectativa de teste existente foi alterada (o diff dos testes só acrescenta casos e importações). Spec sem tela.
