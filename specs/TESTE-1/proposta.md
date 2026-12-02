# Marcar tarefas como concluídas e filtrar a lista

Card: TESTE-1

## Contexto

A lista já representa o estado de uma tarefa pelo campo `Todo.done`, mas a API
cria todas as tarefas como pendentes e a tela não oferece controle para mudar
esse estado nem filtros. A entrega permite concluir e reabrir tarefas e ajuda a
localizá-las na lista.

## O que muda

- Adicionar à API uma operação para definir explicitamente `done` como `true`
  ou `false` numa tarefa existente.
- Mostrar o estado de cada tarefa num controle acessível que permita concluir
  e reabrir a tarefa.
- Expor o estado pendente da atualização e informar quando ela falhar, mantendo
  o estado anterior da tarefa.
- Permitir filtrar a lista por todas, pendentes e concluídas, mantendo a ordem
  de criação.
- Manter a lista e o filtro coerentes quando o estado de uma tarefa mudar.

## Fora do escopo

- Persistir tarefas fora da memória da API.
- Adicionar exclusão, edição de título, ordenação ou busca de tarefas.
- Alterar a criação de tarefas, que continuam começando como pendentes.
- Criar filtros no servidor ou parâmetros de consulta para filtrar a API.

## Critérios de aceite

- **CA-1** Dada uma tarefa pendente existente, quando a API recebe `PATCH /api/todos/{id}` com `{"done":true}`, então responde 200 com a tarefa concluída e a consulta posterior da lista retorna essa tarefa com `done: true`.
- **CA-2** Dada uma tarefa concluída existente, quando a API recebe `PATCH /api/todos/{id}` com `{"done":false}`, então responde 200 com a tarefa pendente e a consulta posterior da lista retorna essa tarefa com `done: false`.
- **CA-3** Dada uma tarefa existente, quando a API recebe uma atualização sem `done` ou com `done` que não seja booleano, então responde 400 e mantém inalterado o estado da tarefa.
- **CA-4** Dado um identificador inválido ou não positivo, quando a API recebe uma atualização para esse identificador, então responde 400 e não altera nenhuma tarefa.
- **CA-5** Dado um identificador positivo sem tarefa correspondente, quando a API recebe uma atualização para esse identificador, então responde 404 e não altera as tarefas existentes.
- **CA-6** Dada uma tarefa pendente ou concluída exibida na tela, quando a pessoa marca ou desmarca seu controle de conclusão e a atualização é aceita pela API, então o controle reflete o novo estado da tarefa.
- **CA-7** Dada uma lista com tarefas pendentes e concluídas, quando a pessoa seleciona Todas, Pendentes ou Concluídas, então vê respectivamente todas as tarefas, somente as pendentes ou somente as concluídas, na ordem de criação, e o filtro selecionado é indicado de forma acessível.
- **CA-8** Dado um filtro Pendentes ou Concluídas ativo e uma tarefa nele exibida, quando a pessoa muda seu estado e a API confirma a atualização, então a tarefa deixa de aparecer nesse filtro e passa a aparecer no filtro correspondente ao novo estado, sem alterar o estado das demais tarefas.
- **CA-9** Dada uma tarefa exibida, quando a pessoa muda seu estado e a API falha ou recusa, então o controle volta ao estado anterior, a tela mostra uma mensagem de erro e o controle fica desabilitado enquanto a atualização está em andamento.

## Decisões tomadas sem consulta

- A alteração usa `PATCH /api/todos/{id}` com um valor explícito `{"done": boolean}`. Definir o estado em vez de enviar uma ação de alternância permite concluir e reabrir a tarefa e torna a operação repetível sem inverter o estado a cada repetição.
- Identificadores que não sejam inteiros positivos são inválidos (400); identificadores positivos sem correspondência retornam 404. Um corpo sem `done` ou com valor de outro tipo retorna 400 sem mutação.
- A filtragem ocorre na tela, não muda os dados retornados pela API e começa em Todas. Os filtros são controles acessíveis com o estado selecionado exposto; a conclusão é representada por uma caixa de seleção cujo estado acompanha `Todo.done`.
- A tela só reflete a alteração após a confirmação da API, seguindo o padrão existente de atualizar a lista depois de uma escrita bem-sucedida. A ordem original das tarefas é preservada.
- Quando existem tarefas, mas nenhuma corresponde ao filtro, a lista filtrada fica sem itens e a tela informa que não há tarefas correspondentes; a mensagem de lista totalmente vazia continua reservada para quando não há tarefas.
- Para o CA-9, enquanto o PATCH está em andamento a caixa de seleção da tarefa fica desabilitada; o estado confirmado não é alterado até a resposta de sucesso. Em falha de rede ou resposta HTTP não bem-sucedida, a tarefa permanece no estado anterior e a tela apresenta uma mensagem acessível de erro.
- Se o GET inicial terminar depois de um PATCH confirmado, a versão atualizada prevalece na reconciliação por ID, como já ocorre para tarefas criadas durante o carregamento.
- O aceite Playwright aceita `WEB_PORT` opcional para rodar com servidores isolados quando a porta padrão já está ocupada; o padrão continua 3000.
