# Evidências — agenda semanal

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-1: mostra segunda a domingo, consulta o intervalo inclusivo e navega na virada de ano" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passos "abre a Semana…" e "navega para a próxima semana e volta com Esta semana") | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-2: combina filtros e mantém prioridade e criação ordenadas dentro de cada dia" | provado |
| CA-3 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-3: projeta somente pendências na semana atual e preserva a coluna de origem" | provado |
| CA-3 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › passo "abre a Semana e vê a atrasada marcada na coluna de hoje" | provado |
| CA-4 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-4: confirma conclusão nas origens, remove projeções e mantém pendências após falha" | provado |
| CA-5 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-5: bloqueia dados parciais e expõe erro quando falha a consulta do %s" (intervalo, lista completa) | provado |
| CA-5 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-5: resposta tardia de outra semana não substitui o período aberto" | provado |
| CA-6 | visual | specs/TESTE-4/telas/04-visualizacao-semana/semana-com-tarefas-light-desktop.png (demais: semana-{vazia,carregando,erro,com-tarefas}-{light,dark}-{celular,desktop}.png) | aprovado |
| CA-7 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-7: reavalia a projeção na meia-noite de domingo para segunda sem alterar a data original" | provado |
| CA-7 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-7: mantém a semana histórica escolhida manualmente ao cruzar a meia-noite" | provado |

Observações (não reprovam): o CA-3 "semanas sem hoje não projetam" é provado pela semana anterior (atrasada aparece só na origem, sem marcador); a semana futura não é exercitada. O teste de CA-5 de falha cobre o estado carregando e o erro, mas não o caso de uma consulta resolver antes da outra de forma observável além de `pending`.
