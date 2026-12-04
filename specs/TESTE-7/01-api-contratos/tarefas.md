# Tarefas: descrição da tarefa na API e PATCH de edição

## Mapa
- Tocar: `packages/contracts/src/todo.ts` e `index.ts`; `apps/api/src/todos/todos.service.ts` (`create`, `update`); `apps/api/src/todos/todos.controller.ts` só se preciso (não deve: o controller só repassa o corpo)
- Exemplo: `finalCreateTodoSchema`/`todoPrioritySchema` em `todo.ts` e a escolha da mensagem 400 em `TodosService.create`; skill `api-nest` e `contratos-typescript`
- Testes atuais: `packages/contracts/src/todo.test.ts` (o caso "aceita somente prioridades válidas e uma única alteração" rejeita `{done, priority}`: segue valendo), `apps/api/src/todos/todos.service.spec.ts`, `apps/api/test/todos.e2e-spec.ts` (`PATCH /api/todos/:id`: "CA-4: altera prioridade e conclusão isoladamente…", "CA-2: PATCH prioriza id inválido…")
- Focados: `pnpm --filter @lista-tarefas/contracts test`; `pnpm --filter @lista-tarefas/api test`; `pnpm test:acceptance:api`
- Depois do contrato mudado, recompile os contratos antes de testar a API (o Turbo faz nos scripts da raiz)

## 1. Contratos

- [x] 1.1 Em `todo.ts`: `MAX_DESCRIPTION_LENGTH = 50000`, `descriptionSchema` (string, `trim`, máx. 50.000; vazio vira `undefined`) e `description?: string` em `Todo`
- [x] 1.2 `finalCreateTodoSchema` com `description` opcional
- [x] 1.3 `updateTodoSchema`: união de `{ done }` e objeto estrito parcial (`title`, `plannedDate`, `priority`, `description`) com ao menos um campo; descrição vazia no PATCH vira remoção (preservar a distinção "ausente" de "vazia" que remove)
- [x] 1.4 Exportar `descriptionSchema` e `MAX_DESCRIPTION_LENGTH` por `index.ts`

## 2. API

- [x] 2.1 `create`: guardar `description` só quando houver texto; mensagem 400 de descrição inválida
- [x] 2.2 `update`: validar tudo antes de mutar; aplicar a edição; remover a chave `description` quando vazia; mensagens por campo e `corpo inválido`; manter a ordem id, corpo, 404

## 3. Testes

- [x] 3.1 Teste do CA-6: em `packages/contracts/src/todo.test.ts`, esquemas aceitam/recusam os casos dos CA-1 a CA-4 (limites 50.000/50.001, vazio, combinações, `done` misturado, chave desconhecida)
- [x] 3.2 Teste do CA-1: em `todos.e2e-spec.ts`, POST com descrição aparada, vazia/espaços/ausente sem a chave, 50.000 ok, 50.001 e tipos errados 400 sem consumir id
- [x] 3.3 Teste do CA-2: PATCH com combinações (um campo, os quatro) devolve a tarefa atualizada e o GET confere; regras de título, data e prioridade iguais às da criação
- [x] 3.4 Teste do CA-3: PATCH com `description: ''` e `'   '` remove a chave; com texto substitui
- [x] 3.5 Teste do CA-4: lista de corpos inválidos devolve 400 com a mensagem do campo e o GET segue idêntico (inclusive corpo com um campo válido e outro inválido)
- [x] 3.6 Teste do CA-5: os testes existentes de PATCH (`done` e `priority`) passam sem mudar expectativas; um teste novo confirma `{ done }` sozinho e `{ done, title }` recusado
- [x] 3.7 Teste do CA-4: unitário do serviço (`todos.service.spec.ts`) para a atomicidade do `update` (campo inválido não altera os válidos)
