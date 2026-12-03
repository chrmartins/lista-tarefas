# Tarefas — tarefas atrasadas na visão Dia

## 1. Projeção e conclusão

- [x] 1.1 Na visão Dia, projetar tarefas pendentes de datas anteriores somente quando o dia aberto é hoje e renderizar “atrasada desde <data>”.
- [x] 1.2 Manter a data original e a identidade da tarefa; aplicar ordenação e filtros existentes à projeção sem alterar cache ou API.
- [x] 1.3 Após confirmação de conclusão, remover a projeção de hoje e manter a tarefa concluída no intervalo da data original; em erro, conservar a tarefa pendente em hoje.
- [x] 1.4 Consultar tarefas sem limites de data para compor a projeção, tratar pendência/falha como estado bloqueante em vez de apresentar uma lista parcial, e reavaliar o relógio local sem recarga preservando seleções manuais.

## 2. Testes e jornada

- [x] 2.1 Teste do CA-3: teste de componente cobre PATCH de conclusão confirmado e falho para tarefa atrasada, sem mutar `plannedDate`.
- [x] 2.2 Teste do CA-4: teste de componente cobre interseção de status/prioridade e ordenação com tarefas atrasadas e do dia, sem criar uma segunda tarefa.
- [x] 2.3 Teste do CA-5: teste de componente com relógio controlado mantém a tela aberta durante a meia-noite, comprova avanço do dia selecionado somente quando apontava para o hoje anterior, projeta a tarefa agora vencida sem mudar sua data original e mantém outra seleção inalterada.
- [x] 2.4 Teste do CA-6: teste de componente mantém GET completo de atrasadas pendente e depois o faz falhar; comprova carregamento/erro acessíveis e ausência da lista parcial do dia como se estivesse completa.
- [x] 2.5 Jornada e2e: estender o único teste em `apps/e2e/tests/jornada-agenda.spec.ts` com passos para reconhecer a data atrasada em hoje, abrir a data original e concluir a tarefa, verificando a remoção de hoje e estado concluído na origem (CA-1, CA-2, CA-3); preservar a jornada e os nomes dos testes preexistentes.
- [x] 2.6 Telas: acrescentar no máximo quatro estados da agenda — vazia, com dados incluindo atrasadas em hoje, carregando e erro — em `apps/e2e/tests/telas.spec.ts` (CA-7), cada um em claro/escuro e 375×812/1280×800, preservando nomes e testes de telas preexistentes.
- [x] 2.7 Rodar testes focados da feature e a jornada e2e pelos scripts do projeto; não rodar build, lint, typecheck nem suíte integral como tarefa.

## 3. Revisão 1

- [x] 3.1 Teste do CA-1: comprovar que a projeção aparece uma vez e não altera a data planejada nem cria outra tarefa no domínio/API.
- [x] 3.2 Teste do CA-2: abrir um terceiro dia distinto de hoje e da origem e comprovar que a atrasada não aparece, além de verificar origem sem marcador.
- [x] 3.3 Corrigir a reconciliação da conclusão com um GET anterior do dia de origem ainda em voo, preservando o PATCH confirmado.
- [x] 3.4 Teste do CA-3: iniciar o GET da origem, confirmar a conclusão em hoje e entregar depois a resposta antiga; verificar que a tarefa continua concluída na origem, além do caso de falha.
- [x] 3.5 Na jornada, localizar o marcador dentro da tarefa criada, para não depender de outras atrasadas com a mesma data.
