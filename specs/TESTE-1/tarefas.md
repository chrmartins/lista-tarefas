# Tarefas: TESTE-1

## 1. Contrato e API

- [x] 1.1 Definir e exportar o contrato compartilhado do corpo de atualização de conclusão.
- [x] 1.2 Implementar no service a validação do estado e do identificador e a atualização da tarefa existente, sem mutar a lista em caso de erro.
- [x] 1.3 Expor `PATCH /api/todos/:id` no controller e mapear as respostas 400, 404 e 200.

## 2. Tela e estado

- [x] 2.1 Adicionar ao hook a atualização da conclusão pela API e refletir a resposta na lista somente após sucesso.
- [x] 2.2 Mostrar em cada tarefa uma caixa de seleção acessível, associada ao título e sincronizada com `done`.
- [x] 2.3 Adicionar os filtros Todas, Pendentes e Concluídas, com estado selecionado acessível e lista filtrada na ordem original.
- [x] 2.4 Diferenciar a lista sem tarefas da lista sem resultados para o filtro selecionado.
- [x] 2.5 Desabilitar a caixa de seleção da tarefa enquanto sua atualização de estado está em andamento.
- [x] 2.6 Tratar falhas de rede e respostas HTTP não bem-sucedidas sem alterar o estado confirmado da tarefa.
- [x] 2.7 Mostrar uma mensagem de erro acessível quando a atualização de estado falhar ou for recusada.

## 3. Testes da API

- [x] 3.1 Teste do CA-1: verificar conclusão via PATCH e persistência do estado no GET seguinte.
- [x] 3.2 Teste do CA-2: verificar reabertura via PATCH e persistência do estado no GET seguinte.
- [x] 3.3 Teste do CA-3: verificar rejeição de corpo sem `done` ou com `done` não booleano, sem mutação.
- [x] 3.4 Teste do CA-4: verificar rejeição de identificador inválido ou não positivo, sem mutação.
- [x] 3.5 Teste do CA-5: verificar 404 para identificador positivo inexistente e preservação das tarefas existentes.

## 4. Testes da tela

- [x] 4.1 Teste do CA-6: verificar marcar e desmarcar uma tarefa pela caixa de seleção e o estado refletido após sucesso da API.
- [x] 4.2 Teste do CA-7: verificar os três filtros, os resultados em cada um, a ordem de criação e a indicação acessível do filtro selecionado.
- [x] 4.3 Teste do CA-8: verificar que mudar o estado move a tarefa para fora do filtro atual e para o filtro correspondente, sem afetar as outras tarefas.
- [x] 4.4 Teste do CA-9: simular recusa HTTP e falha de rede, verificar mensagem de erro e estado anterior preservado, além do controle desabilitado enquanto cada atualização está pendente.

## 5. Teste e2e Playwright

- [x] 5.1 Em `apps/e2e/tests/todos.spec.ts`, testar a jornada de criar e concluir uma tarefa, confirmando que aparece em Concluídas e não em Pendentes.
