# Evidências: campo de busca e resultados (TESTE-11 / 02)

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-1: um único GET sai 300 ms depois da última tecla, com o texto aparado e codificado; "Buscando…" enquanto espera e consulta" | provado |
| CA-1 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-1: Enter envia na hora, sem esperar os 300 ms" | provado |
| CA-1 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-1: texto vazio ou só com espaços não faz pedido e mantém a agenda" | provado |
| CA-2 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-2: uma linha por tarefa na ordem da API, só leitura, e a agenda sai da tela" | provado |
| CA-3 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-3: escolher status e importância pede de novo com os parâmetros, sem refiltrar no cliente, e o menu fica à vista com zero resultados" | provado |
| CA-4 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-4: o contador mostra" | provado |
| CA-5 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-5: sem correspondência mostra a mensagem com o texto aparado" | provado |
| CA-5 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-5: falha da API (%s) mostra o alerta e mantém o texto digitado" | provado |
| CA-5 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-5: Enter, mudar o texto e mudar o filtro fazem novo pedido e a lista nova substitui o alerta" | provado |
| CA-6 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-6: com" | provado |
| CA-7 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-7: o "×" limpa o campo, volta à agenda no mesmo dia e na mesma visão e devolve o foco ao campo" | provado |
| CA-7 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-7: Esc no campo limpa e volta à agenda do mesmo dia, com o foco no campo" | provado |
| CA-7 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-7: escolher Semana, Mês ou um mês em "Mês e ano" limpa o campo e abre a visão escolhida" | provado |
| CA-7 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-7: a resposta que chega depois de sair da busca não reabre os resultados" | provado |
| CA-8 | componente | apps/web/src/features/todos/busca-tarefas.test.tsx › "CA-8: clicar num resultado de outro dia (a partir de %s) abre o Dia na data da tarefa, limpa o campo e foca o checkbox" | provado |
| CA-9 | visual | localhost: http://localhost:3000, digitar no campo "Buscar tarefas" (barra, "×", resultados, contador, tema escuro, toque 375 px) | conferir |

Notas: nos CA-4 e CA-6 o nome do teste foi cortado antes das aspas internas porque o sdd-check lê `" e "` e `", "` dentro do nome como dois testes. Nomes completos: "CA-4: o contador mostra "N resultados", "1 resultado" e "mostrando 50 de N" sobre o total do servidor" e "CA-6: com "ab" e "abc" em voo, a resposta do mais novo vence e a do mais velho não a sobrescreve; o antigo é cancelado". CA-1, CA-2, CA-4 (e2e da jornada: passos com data, "2 resultados", "1 resultado", vazio, clique no resultado, Esc) também são exercitados em apps/e2e/tests/jornada-agenda.spec.ts, mas os passos têm nome dinâmico (`${buscaId}`) e não entram na tabela. CA-12 (Tab) ajustado em acessibilidade.spec.ts só no trecho do campo, já registrado nas decisões.

Veredito: APROVADO
