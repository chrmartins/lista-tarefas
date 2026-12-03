# Evidências — agenda diária e criação com importância

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/agenda-navegacao.test.tsx › "CA-1: apresenta dados e data corretos ao retroceder e voltar a Hoje usando o cache" | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-criacao.test.tsx › "CA-2: cria com a data aberta ou outra data e importância escolhida, recusando data vazia" | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-criacao.test.tsx › "CA-2: permite escolher importância baixa e envia baixa no POST" | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-criacao.test.tsx › "CA-2: bloqueia envio duplicado e permite nova tentativa após falha" | provado |
| CA-2 | unitário | packages/contracts/src/todo.test.ts › "CA-1: valida datas de calendário e distingue criação transitória do contrato final" | provado |
| CA-3 | componente | apps/web/src/features/todos/agenda-importancia.test.tsx › "CA-3: ordena importâncias e datas de criação e reordena após confirmação" | provado |
| CA-4 | componente | apps/web/src/features/todos/agenda-filtros.test.tsx › "CA-4: combina status e importância e diferencia filtro sem resultados de agenda vazia" | provado |
| CA-5 | componente | apps/web/src/features/todos/agenda-importancia.test.tsx › "CA-5: bloqueia alteração pendente e preserva importância confirmada quando PATCH falha" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-consulta.test.tsx › "CA-6: consulta o dia selecionado e ignora resposta antiga fora de ordem" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-consulta.test.tsx › "CA-6: apresenta carregamento seguido do vazio ao concluir consulta sem dados" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-consulta.test.tsx › "CA-6: apresenta erro acessível quando a consulta do dia falha" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-consulta.test.tsx › "CA-6: preserva tarefa criada para dia não consultado e mostra erro quando o GET desse dia falha" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-consulta.test.tsx › "CA-6: preserva erro de dia já consultado ao criar tarefa para ele em outro dia" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-consulta.test.tsx › "CA-6: mantém erro e tarefas ao criar novamente para outro dia cujo GET falhou com dados parciais" | provado |
| CA-7 | visual | telas/02-visualizacao-dia-reverificacao-20261203/com-tarefas-light-celular.png | aprovado |
| CA-7 | visual | telas/02-visualizacao-dia-reverificacao-20261203/com-tarefas-light-desktop.png | aprovado |
| CA-7 | visual | telas/02-visualizacao-dia-reverificacao-20261203/com-tarefas-dark-celular.png | aprovado |
| CA-7 | visual | telas/02-visualizacao-dia-reverificacao-20261203/com-tarefas-dark-desktop.png | aprovado |
| CA-8 | integração | apps/api/test/todos.e2e-spec.ts › "CA-8: rejeita data omitida sem alterar tarefas nem consumir id" | provado |
| CA-8 | componente | apps/web/src/features/todos/agenda-criacao.test.tsx › "CA-8: envia a data local selecionada mesmo diferente do dia aberto" | provado |

A jornada `apps/e2e/tests/jornada-agenda.spec.ts` › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" cobre o caminho principal; os casos restantes são provados pelos testes de componente acima.

As 16 capturas dos quatro estados estão no diretório de reverificação. O desenvolvedor aprovou as telas; foi informado que as capturas de reverificação são idênticas às aprovadas. Nas imagens abertas, o texto da importância também aparece riscado na tarefa concluída.

Verificação informada: build, lint, typecheck, 161 testes, 52 de aceite, 7 e2e, 21 e2e com três repetições e 16 telas passaram; lint teve três avisos e um teste web emitiu aviso de `act(...)`. Não foram executados novamente nesta revisão.
