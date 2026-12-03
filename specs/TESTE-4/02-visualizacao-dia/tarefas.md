# Tarefas — agenda diária e criação com importância

## 1. Estado e consulta do dia

- [x] 1.1 Após 01, adicionar estado Zustand para visualização, dia aberto e filtros; inicializar em Dia de hoje e sem filtros.
- [x] 1.2 Consultar tarefas pelo intervalo do dia via TanStack Query e impedir que resposta de consulta anterior substitua a data selecionada.
- [x] 1.3 Implementar navegação anterior/próximo e Hoje, com controles acessíveis e data atual visível.

## 2. Criação, ordenação e filtros

- [x] 2.1 Implementar criação com data inicial igual ao dia aberto, seletor de outra data, prioridade média inicial e escolha de prioridade; enviar sempre `plannedDate` local no POST.
- [x] 2.2 Ordenar por importância alta, média, baixa e ordem de criação em empate; exibir indicador textual da importância e controles para alterá-la.
- [x] 2.3 Implementar filtros de status e importância combinados, com estado vazio específico quando a combinação não encontra tarefas.
- [x] 2.4 Teste do CA-2 e CA-5: em teste de componente, provar POST com dia aberto e dia alternativo, recusa de data vazia/inválida sem POST, trava contra POST duplicado, reabilitação após falha, bloqueio durante PATCH, atualização bem-sucedida e preservação da prioridade confirmada com mensagem acessível; manter nomes e expectativas dos testes existentes de envio duplo/retry em `todos-race.test.tsx`.
- [x] 2.5 Teste do CA-3: em teste de componente, cobrir ordenação por importância e criação, alteração confirmada da importância e falha de PATCH sem perder o valor confirmado ou o indicador textual.
- [x] 2.6 Teste do CA-4: em teste de componente, cobrir a interseção dos filtros de status e importância, inclusive a combinação sem resultados.
- [x] 2.7 Teste do CA-6: em teste de componente, cobrir carregamento, vazio, falha da consulta e respostas fora de ordem ao navegar entre dias.
- [x] 2.8 Teste do CA-8: em teste HTTP da API, provar que POST sem `plannedDate` agora responde 400 sem mutação; em teste de componente, confirmar que o POST da web sempre inclui a data local selecionada, mesmo diferente do dia aberto.

## 3. Jornada e aparência

- [x] 3.1 Jornada e2e: criar ou estender o único teste em `apps/e2e/tests/jornada-agenda.spec.ts` com passos nomeados para navegar no Dia, criar para a data aberta, escolher importância e observar a tarefa (CA-1, CA-2, CA-3); não renomear nem remover testes e jornadas preexistentes.
- [x] 3.2 Telas: acrescentar no máximo quatro estados da agenda — vazia, com dados incluindo prioridades, carregando e erro — em `apps/e2e/tests/telas.spec.ts` (CA-7), cada um em claro/escuro e 375×812/1280×800, preservando nomes e testes de telas preexistentes.
- [x] 3.3 Rodar testes focados da feature e a jornada e2e com `WEB_PORT=3100 API_PORT=3101`; não rodar a verificação completa como tarefa.

## 4. Revisão 1

- [x] 4.1 Teste do CA-1: verificar os dados do dia correto e a data visível ao retroceder e ao retornar a Hoje, inclusive usando cache quando houver.
- [x] 4.2 Teste do CA-2: selecionar importância baixa na criação e verificar que o POST envia `baixa`.
- [x] 4.3 CA-6: corrigir a criação para dia ainda não consultado, preservando a tarefa confirmada e evitando que uma falha da consulta seja apresentada como agenda vazia.
- [x] 4.4 Teste do CA-6: criar para outro dia ainda não consultado, navegar até ele e falhar o GET; verificar erro acessível e ausência de vazio falso, preservando a tarefa confirmada.
