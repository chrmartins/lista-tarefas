# Poder excluir uma tarefa

Card: TESTE-9
Base: dcedd5647e95599280c0ae4586b67f8f88bc34b0
Aprovação visual: não

## Contexto

Hoje a lista só cria, conclui e edita tarefas: não há como apagar uma criada por engano ou que perdeu o sentido. O card pede "poder excluir uma tarefa". A API ganha `DELETE /api/todos/:id` e o painel de Detalhes (modo leitura) ganha o botão **Excluir**, com uma confirmação inline antes de apagar de vez. Cabe numa spec só (API, tela e cache do web).

## O que muda

- API: `DELETE /api/todos/:id` (controller + `TodosService.remove`): 204 sem corpo; id inválido 400 (mesma mensagem do PATCH); inexistente 404 `Tarefa não encontrada` (P2025 e id acima de 2147483647, como no PATCH); banco fora 503 (filtro existente). Sem mudança de schema nem de contrato (`packages/contracts`).
- Web, `todo-details.tsx`: botão **Excluir** no rodapé do painel em leitura, ao lado de Editar (não aparece em edição). Ele abre uma confirmação inline no padrão do aviso "Descartar alterações?" (`role="alertdialog"`, "Excluir esta tarefa?", botões Excluir e Cancelar), com o foco em Cancelar.
- Web, `use-todos.ts`: `removeTodo(id)` (DELETE com trava por id, igual ao `updateTodo`) e remoção da tarefa de todos os caches (`['todos', data]`, intervalos Semana/Mês, `['todos','all']`) e das sessões (`updated`, `unqueried`), com um registro `deleted` na sessão para um GET em voo não ressuscitar a tarefa (mesma armadilha do `moved`, ver aprendizados do TESTE-7).
- Web, `todos-panel.tsx`: ao confirmar, o painel fecha, `openId` e a edição suja são zerados, os vizinhos sobem com o movimento já existente (`rememberPositions`) e o foco vai ao campo "Nova tarefa". Um aviso `role="status"` diz "Tarefa excluída."
- `DESIGN.md`: uma regra para o Excluir (fantasma, no painel, com confirmação).

## Fora do escopo

- Desfazer depois de excluir (lixeira, "Desfazer" temporário), exclusão em lote e exclusão por atalho de teclado.
- Exclusão lógica (`deletedAt`): é exclusão definitiva; sem migração.
- Excluir na Semana/Mês sem passar pelo Dia (a Semana já abre o Dia pelo botão Detalhes).
- Animação própria de saída da tarefa excluída (só o movimento dos vizinhos que já existe).
- Autenticação e permissões (o app não tem usuários).

## Critérios de aceite

- **CA-1** Dado duas tarefas existentes, quando `DELETE /api/todos/:id` de uma, então responde 204 sem corpo, o GET deixa de listá-la, a outra continua igual e os ids seguintes não são reaproveitados
- **CA-2** Dado um id inválido (`abc`, `0`, `-1`, `1.5`, `1e3`), quando `DELETE /api/todos/:id`, então responde 400 `id deve ser um inteiro positivo` e nenhuma tarefa é removida
- **CA-3** Dado um id positivo inexistente (inclusive acima de 2147483647) ou já excluído, quando `DELETE /api/todos/:id`, então responde 404 `Tarefa não encontrada` e nenhuma tarefa é removida
- **CA-4** Dado o banco fora do ar, quando `DELETE /api/todos/:id`, então responde 503 `Banco de dados indisponível`
- **CA-5** Dado o painel de Detalhes aberto, quando a pessoa clica na lixeira da linha, então aparece uma só confirmação "Excluir esta tarefa?", no rodapé do painel no lugar de Editar, com o foco em Cancelar e nenhum DELETE enviado; Cancelar ou Esc fecham a confirmação, devolvem o foco à lixeira e mantêm a tarefa; o painel não tem botão Excluir próprio
- **CA-6** Dado a confirmação aberta, quando a pessoa confirma e a API responde 204, então um único `DELETE /api/todos/:id` é enviado, a tarefa some da lista (e da contagem da faixa de dias e das tarefas atrasadas), o painel fecha, o foco vai ao campo "Nova tarefa" e aparece o aviso "Tarefa excluída."
- **CA-7** Dado um DELETE em andamento, quando a pessoa clica de novo em confirmar ou tenta concluir ou mudar a importância da mesma tarefa, então os controles ficam desabilitados e só um DELETE é enviado
- **CA-8** Dado que a API falha (rede, 5xx ou 4xx com mensagem), quando a pessoa confirma, então a tarefa continua na lista, a confirmação mostra o alerta `Não foi possível excluir a tarefa. Tente novamente.` (ou a mensagem do 4xx) e confirmar de novo tenta outra vez; já com 404 (excluída em outra aba), a tarefa sai da lista como sucesso
- **CA-9** Dado um GET do dia ainda em voo (ou a semana e a lista de atrasadas em cache), quando a tarefa é excluída, então ela não reaparece quando o GET atrasado resolve e some também da Semana, do Mês e das atrasadas, sem GET extra
- **CA-10** Dado uma tarefa no Dia, quando se olha a lixeira da linha e a confirmação, então ficam discretas (lixeira fantasma ao lado de Detalhes, sempre à vista; a confirmação numa linha, no rodapé do painel ou abaixo da linha), legíveis com contraste AA e coerentes com o aviso "Descartar alterações?" (visual)
- **CA-11** Dado uma tarefa na lista do Dia, quando a pessoa clica na lixeira da linha (`Excluir <título>`), então a mesma confirmação "Excluir esta tarefa?" aparece logo abaixo da linha com o foco em Cancelar, sem enviar DELETE; Cancelar ou Esc a fecham e devolvem o foco à lixeira; confirmar exclui como no CA-6

## Decisões do desenvolvedor

- O card pede apenas "poder excluir uma tarefa"; nada mais foi especificado.
- Excluir também pela linha: ícone de lixeira nas ações da linha (Dia), além do botão no rodapé do painel (pedido ao conferir a entrega no localhost: no painel, com descrição longa, o botão ficava escondido).
- Lixeira ao lado do ícone de Detalhes e sempre à vista (não só no hover, depois do selo): pedido ao conferir no localhost, porque escondida no hover ele não a encontrou.
- Sem botão Excluir no painel: com a lixeira sempre à vista, ficavam três "Excluir" na tela e duas confirmações podiam abrir juntas. A lixeira é o único caminho; com o painel aberto a confirmação ocupa o rodapé, no lugar de Editar (substitui a decisão "linha e painel").
- Detalhes e o selo de importância também sempre à vista na linha do Dia (antes só no hover para tarefa sem descrição e Média/Baixa): a lixeira ficava sozinha. Muda a regra antiga do `DESIGN.md` (linha limpa).
- Spec aprovada em 2026-12-04, incluindo as cinco decisões sugeridas pelo planejador (botão nos Detalhes, confirmação inline, sem desfazer, 404 como sucesso, foco no campo "Nova tarefa").

## Decisões tomadas sem consulta

- ~~Botão só no painel de Detalhes, não na linha~~: substituída pela decisão do desenvolvedor (linha e painel).
- Confirmação inline em vez de excluir direto ou de modal: a exclusão é definitiva e o projeto já tem o padrão do aviso "Descartar alterações?".
- Exclusão definitiva, sem desfazer: o card não pede e evita migração/estado extra.
- 404 no DELETE do web conta como sucesso: a tarefa já não existe, que era o objetivo.
- Resposta 204 (sem corpo) em vez de devolver a tarefa: convenção REST, e o web só precisa do id.
- Foco após excluir vai ao campo "Nova tarefa": o botão que abriu o painel deixou de existir.
- `acessibilidade.spec.ts` › "CA-12: opera formulário, filtros e conclusão por teclado no tema escuro" (TESTE-2) ganhou a parada de Tab da lixeira, entre Detalhes e o selo: a ordem mudou porque a linha ganhou um controle; o resto da expectativa ficou igual.
- A jornada estende `apps/e2e/tests/jornada-agenda.spec.ts` (já cobre o painel de Detalhes), não cria arquivo novo.
