# Evidências — calendário mensal e seletor de mês/ano

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-1: o seletor abre Mês em 1999 e 2101 sem ajustar o ano, a partir de Dia, Semana e Mês" | provado |
| CA-1 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-1: navega entre meses anterior e próximo na virada de ano" | provado |
| CA-1 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-1: ano incompleto não troca o período e o campo volta ao ano aberto ao sair" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passo "abre o Mês, seleciona hoje e confirma a visão Dia": select Mês e campo Ano presentes) | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-2: totais e concluídas ignoram filtros e não projetam atrasadas em hoje" | provado |
| CA-3 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-3: o indicador de alta pendente deriva de todas as tarefas do dia, com qualquer filtro" | provado |
| CA-4 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-4: selecionar um dia abre Dia nessa data e preserva os filtros" | provado |
| CA-4 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › mesmo teste da jornada (passo do Mês: clica em hoje e confirma Dia) | provado |
| CA-5 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-5: mês vazio mostra aviso sem erro e carregando mostra estado próprio" | provado |
| CA-5 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-5: falha na consulta mensal mostra erro e não o aviso de mês vazio" | provado |
| CA-5 | componente | apps/web/src/features/todos/agenda-mes.test.tsx › "CA-5: resposta antiga de um mês não substitui o mês atual" | provado |
| CA-6 | visual | telas/05-mes-e-seletor/mes-com-tarefas-light-desktop.png (demais: mes-{vazia,carregando,erro}-{light,dark}-{celular,desktop}.png) | aprovado |

Observações:
- A jornada não cobre a escolha de um período pelo seletor nem o retorno ao Dia por "Dia"; CA-1 nesse ponto fica no teste de componente (conforme a proposta, anos remotos ficam fora da e2e). Não é falha.
- Telas aprovadas pelo desenvolvedor, que depois pediu o select Mês + Ano e a regeneração sem nova parada; as 16 imagens em telas/05-mes-e-seletor já são da versão final.
