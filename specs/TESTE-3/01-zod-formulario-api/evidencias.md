# Evidências: TESTE-3 — contratos, formulário e API

Rodada de revisão: 3

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: aceita e apara títulos de 1 a 200 caracteres após trim" | provado |
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: rejeita corpo ou título inválido %j" | provado |
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: aceita done booleano %s" | provado |
| CA-1 | unitário | packages/contracts/src/todo.test.ts › "CA-1: rejeita corpo ou done inválido %j" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "cria a tarefa com title aparado, done false e createdAt em ISO" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "%s" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "sem corpo" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: POST inválido preserva tarefas preexistentes e não consome id" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: PATCH prioriza id inválido, depois corpo inválido e por último id inexistente" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-1: conclui uma tarefa pendente e o GET posterior mantém a conclusão" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: reabre uma tarefa concluída e o GET posterior mantém o estado pendente" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-3: rejeita done ausente ou não booleano sem alterar o estado" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-4: rejeita identificadores inválidos ou não positivos sem alterar tarefas" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-5: retorna 404 para identificador positivo inexistente sem alterar tarefas" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-panel.test.tsx › "CA-3: espaços preservam a lista e o campo sem enviar POST nem criar tarefa" | provado |
| CA-4 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-4 | componente | apps/web/src/features/todos/todos-completion.test.tsx › "CA-7: filtra tarefas na ordem de criação e indica o filtro selecionado de forma acessível" | provado |

`%s` e `%j` são nomes parametrizados como declarados no código. As linhas de CA-2, em conjunto, cobrem as situações do critério; os nomes CA-1 a CA-5 dos testes antigos não foram alterados.

## Lacunas e observações

- As lacunas de CA-2 e CA-3 da revisão 1 foram cobertas pelos testes focados autorizados. A jornada, isoladamente, não prova ausência de POST para espaços.
- As lacunas conhecidas de UI vazia/201 caracteres, resposta 400 real e texto de todas as mensagens PATCH foram aceitas na spec limitada; não se solicita teste adicional nesta revisão.
- Dívida prévia: a jornada usa `tarefas.last()` sobre a lista inteira; `apps/e2e/tests/acessibilidade.spec.ts` › "CA-10: elimina movimento sob preferência reduzida e mantém as ações disponíveis" mede estilos computados e eventos de movimento. Divergem de `sdd-e2e`, mas não foram alterados desde a base; por decisão do usuário, seus testes e expectativas devem ser preservados. As tarefas 5.1 e 5.2 e a proposta documentam a decisão; eventual refatoração exige escopo e autorização próprios.
- Existem as 16 imagens de referência em `telas/antes/` e a jornada. Foram abertas `com-tarefas-dark-desktop.png` e `erro-light-celular.png`, sem problema visual evidente. Não há CA visual nem comparação com capturas posteriores nesta entrega; a captura anterior à migração foi informada pelo fluxo, não verificável somente pelas imagens.
- Segundo o verificador, build, lint, typecheck, `pnpm test` (129 passaram) e `pnpm test:acceptance` (46 passaram) passaram, com cache Turbo. Não foram reexecutados nesta revisão.
