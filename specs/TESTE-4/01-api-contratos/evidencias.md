# Evidências — campos planejados, importância e consulta por período

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: valida datas de calendário e distingue criação transitória do contrato final" | provado |
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: aceita somente prioridades válidas e uma única alteração" | provado |
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: aceita e apara títulos de 1 a 200 caracteres após trim" | provado |
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: rejeita corpo ou título inválido %j" | provado |
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: aceita done booleano %s" | provado |
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: rejeita corpo ou done inválido %j" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: cria com data explícita ou fallback UTC e prioridade padrão ou informada" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: POST inválido preserva tarefas preexistentes e não consome id" | provado |
| CA-3 | integração | apps/api/test/todos.e2e-spec.ts › "CA-3: lista tudo ou somente datas dentro do intervalo inclusivo e preserva dados em erros" | provado |
| CA-4 | integração | apps/api/test/todos.e2e-spec.ts › "CA-4: altera prioridade e conclusão isoladamente e não sofre mutações em falhas" | provado |
| CA-4 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: PATCH prioriza id inválido, depois corpo inválido e por último id inexistente" | provado |
| CA-4 | integração | apps/api/test/todos.e2e-spec.ts › "CA-3: rejeita done ausente ou não booleano sem alterar o estado" | provado |
| CA-5 | integração | apps/api/test/todos.e2e-spec.ts › "CA-5: rejeita datas inválidas sem mutação nem consumo de id e aceita omissão" | provado |
