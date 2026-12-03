# Evidências — tarefas atrasadas na visão Dia

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/agenda-atrasadas.test.tsx › "CA-1: projeta uma única vez sem mudar a data ou criar outra tarefa na API" | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-atrasadas.test.tsx › "CA-2: não injeta atrasada em terceiro dia e a mostra sem marcador na origem" | provado |
| CA-3 | componente | apps/web/src/features/todos/agenda-atrasadas.test.tsx › "CA-3: GET antigo da origem em voo não desfaz PATCH confirmado; falha mantém a atrasada" | provado |
| CA-3 | componente | apps/web/src/features/todos/agenda-atrasadas.test.tsx › "CA-3: conclusão confirmada remove a atrasada de hoje e preserva a data original; falha mantém a pendência" | provado |
| CA-4 | componente | apps/web/src/features/todos/agenda-atrasadas.test.tsx › "CA-4: aplica filtros, prioridade e ordenação à projeção de hoje sem duplicar tarefas" | provado |
| CA-5 | componente | apps/web/src/features/todos/agenda-atrasadas.test.tsx › "CA-5: ao cruzar a meia-noite avança hoje, projeta a tarefa sem mutá-la e preserva outra data selecionada" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-atrasadas.test.tsx › "CA-6: bloqueia dados parciais enquanto a lista completa carrega e mostra erro se ela falha" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-atrasadas.test.tsx › "CA-4: aplica filtros, prioridade e ordenação à projeção de hoje sem duplicar tarefas" | provado |
| CA-7 | visual | telas/03-atrasadas-no-dia-reverificacao-20261203/com-tarefas-light-celular.png | aprovado |
| CA-7 | visual | telas/03-atrasadas-no-dia-reverificacao-20261203/com-tarefas-dark-celular.png | aprovado |
| CA-7 | visual | telas/03-atrasadas-no-dia-reverificacao-20261203/com-tarefas-light-desktop.png | aprovado |
| CA-7 | visual | telas/03-atrasadas-no-dia-reverificacao-20261203/com-tarefas-dark-desktop.png | aprovado |

Jornada complementar: apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)". O marcador é localizado dentro da tarefa criada; a jornada também confere a origem e a conclusão.

A corrida GET/PATCH é exercitada com o GET da origem ainda ativo, resposta antiga após o PATCH e verificação da conclusão na origem. As quatro telas com tarefas foram examinadas: o marcador é pequeno, especialmente no celular, mas não encobre título ou controle. O desenvolvedor aprovou as telas; segundo o orquestrador, as 16 capturas da reverificação são idênticas às aprovadas.

Verificação informada pelo orquestrador: build, lint, typecheck, testes, aceite, e2e, e2e repetido três vezes e 16 telas passaram. Lint emitiu três avisos e um teste web emitiu aviso de `act(...)`.
