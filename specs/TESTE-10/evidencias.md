# Evidências — poder desfazer a exclusão de uma tarefa

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/todos.e2e-spec.ts › "CA-1: DELETE marca deletedAt, esconde a tarefa de todas as leituras e do PATCH e não reaproveita o id" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: DELETE inválido dá 400, inexistente ou já excluído dá 404 e o segundo DELETE não muda o deletedAt" | provado |
| CA-2 | unitário | apps/api/src/todos/todos.service.spec.ts › "CA-2: remove é exclusão lógica: a linha fica com deletedAt e o segundo remove dá 404 sem mudá-lo" | provado |
| CA-3 | integração | apps/api/test/todos.e2e-spec.ts › "CA-3: restore devolve a tarefa idêntica, com deletedAt nulo e na mesma posição" | provado |
| CA-4 | integração | apps/api/test/todos.e2e-spec.ts › "CA-4: restore recusa id inválido (400), inexistente (404), ativa ou repetida (409) e vencida (410)" | provado |
| CA-4 | integração | apps/api/test/banco-indisponivel.e2e-spec.ts › "CA-4: restore com o banco fora responde 503 e id inválido continua 400" | provado |
| CA-5 | integração | apps/api/test/todos.e2e-spec.ts › "CA-5: o DELETE sozinho é o gatilho da purga" | provado |
| CA-5 | integração | apps/api/test/todos.e2e-spec.ts › "CA-5: o POST é o gatilho da purga" | provado |
| CA-5 | integração | apps/api/test/todos.e2e-spec.ts › "CA-5: o restore da recente apaga a vencida sem apagar a restaurada" | provado |
| CA-5 | integração | apps/api/test/todos.e2e-spec.ts › "CA-5: restore da própria vencida dá 410 na primeira vez e 404 depois" | provado |
| CA-6 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-6: linhas existentes antes da migração do deletedAt continuam visíveis e a coluna aceita nulo" | provado |
| CA-6 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-11: prisma migrate diff entre as migrações e o schema.prisma não mostra diferença" | provado |
| CA-7 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-7: excluir mostra o aviso com Desfazer, sem toast nem alertdialog; a segunda exclusão substitui o aviso" | provado |
| CA-7 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-7: durante o POST o botão fica desabilitado e o duplo clique envia um só restore" | provado |
| CA-8 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-8: Desfazer envia um POST, a tarefa volta à mesma posição, o aviso vira "Tarefa restaurada." e o foco vai ao checkbox" | provado |
| CA-8 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-8: a tarefa atrasada volta às atrasadas e, com outro dia aberto, o foco vai a "Nova tarefa"" | provado |
| CA-8 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "desfaz: a tarefa volta, aparece "Tarefa restaurada." e o foco está na tarefa" | provado |
| CA-9 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-9: trocar de dia e de visão mantém o aviso; ao desfazer a tarefa volta em Dia, Semana e Mês e não duplica" | provado |
| CA-9 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-9: remontar o painel (como recarregar a página) não mostra aviso nem Desfazer" | provado |
| CA-9 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-9: restore com o GET do Mês em voo e atrasado não perde nem duplica a tarefa em Dia, Semana e atrasadas" | provado |
| CA-9 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "exclui de novo e, ao recarregar, o aviso e o Desfazer somem e a tarefa continua excluída" | provado |
| CA-9 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-9: com o Mês já carregado, depois de excluir e desfazer, abrir o Mês mostra a tarefa restaurada uma única vez" | provado |
| CA-10 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-10: o aviso some em 8 s sem hover nem foco" | provado |
| CA-10 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-10: com o ponteiro dentro ele continua além dos 8 s e, ao sair, recomeça com 8 s inteiros" | provado |
| CA-10 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-10: com o foco dentro ele continua à vista e, ao tirar o foco, recomeça com 8 s inteiros" | provado |
| CA-10 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-10: passados 50 s desde a exclusão o aviso some mesmo com o ponteiro dentro" | provado |
| CA-10 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-10: "Tarefa restaurada." também some depois de 8 s" | provado |
| CA-11 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-11: quando %s o alerta aparece, o botão é mantido e uma nova tentativa envia outro POST" | provado |
| CA-11 | componente | apps/web/src/features/todos/desfazer-exclusao.test.tsx › "CA-11: 410 mostra a mensagem do servidor num alerta, encerra o aviso e a tarefa continua fora da lista" | provado |
| CA-12 | visual | localhost: Dia › excluir uma tarefa › aviso "Tarefa excluída." com o botão Desfazer | conferir |

Notas:
- CA-9, parte "Mês": o teste novo carrega o Mês (2 tarefas hoje), exclui e desfaz, reabre o Mês e confere a contagem 2 sem GET novo; falharia se o restore não devolvesse a tarefa ao cache do Mês (1) ou a duplicasse (3).
- CA-7 (aviso na jornada) e CA-3 do e2e: o passo "exclui pela lixeira e o aviso mostra Desfazer" também existe na jornada, mas a evidência de CA-7 já está em componente.
- Os testes de API gravam `deletedAt` direto no banco para provar a janela e falhariam se o filtro, a janela ou a purga quebrassem. Os de tempo (CA-10) usam relógio falso real, sem asserção vazia.
- Testes antigos (`detalhes-leitura.test.tsx`, `todos-cache.test.tsx`, `todos-race.test.tsx`, DELETE do TESTE-9) não foram modificados: conferido no `git status`.
- Dívida: nenhuma nova encontrada.

Veredito: APROVADO
