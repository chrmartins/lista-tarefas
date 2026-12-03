# Campos planejados, importância e consulta por período
Card: TESTE-4
Base: 0ae31becf15055580820e2d598749401f9ba1c87

## Contexto

A aplicação guarda tarefas em memória e hoje cada `Todo` contém título, conclusão e criação; o `GET /api/todos` lista tudo e o `PATCH` altera apenas `done`. Para a agenda, API e web precisam compartilhar uma data planejada sem fuso horário, importância e operações HTTP validadas. As referências são `packages/contracts/src/todo.ts`, `apps/api/src/todos/todos.service.ts`, `apps/api/src/todos/todos.controller.ts` e `apps/api/test/todos.e2e-spec.ts`. O histórico da área inclui bugs de POST inválido consumindo id e de reconciliação entre GET e POST; preservar as garantias e testes desses fluxos.

## O que muda

- Acrescentar ao `Todo` `plannedDate` (`YYYY-MM-DD`) e `priority` (`alta`, `media` ou `baixa`), publicar os esquemas e tipos em `@lista-tarefas/contracts` e validar dados recebidos pela API em runtime.
- Aceitar data planejada válida e importância opcional (padrão `media`). Como a interface existente ainda não envia data, durante esta entrega a API aceita data omitida e usa somente como compatibilidade transitória o dia UTC da criação (`createdAt.slice(0, 10)`); o GET sem intervalo continua listando a tarefa como antes. Na entrega `02-visualizacao-dia`, a web passa a enviar sempre a data local selecionada e, na mesma entrega, a API remove o fallback e volta a rejeitar data omitida. O contrato final exige `plannedDate`; a data local nunca é inferida pelo servidor.
- Manter `GET /api/todos` sem parâmetros como listagem completa e aceitar `from` e `to` juntos para consulta inclusiva por intervalo de datas. Rejeitar intervalo incompleto, datas impossíveis/malformadas e intervalo invertido com 400.
- Ampliar `PATCH /api/todos/:id` para alterar `done` ou `priority`, um campo por chamada, sem afetar os demais campos. Preservar status, validação do id, mensagens e ausência de mutação em falhas.
- Atualizar expectativas e fixtures dos testes preexistentes para o novo contrato sem apagar nem enfraquecer as verificações de criação, conclusão, ids e falhas.

## Fora do escopo

Persistência fora da memória, autenticação/permissões, paginação, edição da data planejada após criar, hora do dia, recorrência, lembretes, categorias e ordenação de apresentação na API. Não há tela nesta entrega.

## Critérios de aceite

- **CA-1** Dado o contrato de tarefas, quando esquemas recebem títulos, datas planejadas e importâncias válidos ou inválidos, então aceitam datas ISO de calendário e apenas `alta`, `media` e `baixa`, rejeitam data vazia, formato incorreto ou dia impossível, preservam a validação de título existente, aceitam temporariamente `plannedDate` omitida apenas na criação, e a atualização aceita exatamente `done` booleano ou `priority` válida.
- **CA-2** Dado um POST válido com ou sem data planejada, quando a tarefa é criada nesta etapa de transição, então a resposta e o GET incluem `plannedDate` e `priority`, a data explícita é preservada, a omitida recebe apenas a data UTC da criação, a importância omitida é `media`, e um POST inválido não altera tarefas nem consome id.
- **CA-3** Dada a listagem de tarefas, quando GET é chamado sem intervalo ou com `from` e `to` válidos, então retorna respectivamente todas as tarefas ou somente as cuja data planejada está nos limites inclusivos; quando apenas um limite é enviado, uma data malformada/impossível ou `from` é posterior a `to`, então responde 400 sem alterar dados.
- **CA-4** Dada uma tarefa existente, quando PATCH altera sua importância ou conclusão, então devolve e conserva todos os demais campos; quando importância, corpo ou id são inválidos ou a tarefa não existe, então responde com erro apropriado e não altera nenhuma tarefa.
- **CA-5** Dada uma criação com data vazia, fora do formato ou inexistente no calendário, quando POST é enviado, então responde 400, preserva a lista e o próximo POST válido recebe o id seguinte não consumido; data omitida ainda é aceita somente durante esta etapa de transição.

## Decisões do desenvolvedor

- Cada tarefa tem data planejada e importância alta, média ou baixa; importância média é o padrão e pode ser alterada depois.
- O início da criação usa o dia aberto e permite escolher outro dia; datas de tarefas vencidas permanecem originais.
- Ordenar importância alta primeiro e preservar ordem de criação em empates; a marca visual de importância não pode depender somente de cor; combinar filtro de importância com filtro de status.
- A visão Dia tem navegação anterior/próximo e Hoje; a Semana vai de segunda a domingo; o Mês mostra contagens totais e concluídas e indicador de alguma alta pendente; clicar num dia abre Dia.
- A API em memória recebe os novos campos, oferece consulta por intervalo e alteração da importância.
- Se a semana aberta contém hoje, tarefas pendentes atrasadas são exibidas também na coluna de hoje com “atrasada desde <data>”, como na visão Dia; em semanas que não contêm hoje, não são exibidas.
- No Mês, contagens total e concluídas ignoram todos os filtros; filtros valem nas listas Dia e Semana; atrasadas não contam em hoje no calendário mensal e contam somente na data gravada.
- A marca de atraso aparece somente na lista do dia de hoje. Ao concluir uma atrasada, ela some de hoje e aparece concluída no dia original.
- O seletor de mês e ano existe em todas as visualizações; selecionar um período abre Mês desse período, sem restrição arbitrária de anos.
- Usar contratos Zod, TanStack Query, Zustand para dia, visualização e filtros, e shadcn/ui. A aparência deve aguardar aprovação do desenvolvedor.
- Haverá uma única jornada e2e nova, `apps/e2e/tests/jornada-agenda.spec.ts`, estendida incrementalmente nas specs 02–05 pelos passos principais; casos de borda ficam em testes de componente.
- As telas terão no máximo quatro estados por spec, cada estado em claro/escuro e 375×812/1280×800.
- Preservar os nomes e os testes preexistentes; a nova jornada incremental não substitui nem proíbe a suíte de e2e já existente.

## Decisões tomadas sem consulta

- Manter `createTodoSchema` transitório para a web atual e publicar `finalCreateTodoSchema` com data obrigatória para o contrato definitivo.
- Usar datas de calendário locais, sem hora nem conversão de fuso, no formato ISO `YYYY-MM-DD`; a data inicial é o dia atualmente aberto, que começa no dia local de hoje.
- `plannedDate` é temporariamente opcional no POST nesta etapa para não quebrar a web atual; a compatibilidade termina em `02-visualizacao-dia`, que fará a web sempre enviar o dia local selecionado e tornará a data obrigatória na API. `priority` é opcional com padrão no servidor; PATCH aceita exatamente uma propriedade (`done` ou `priority`) por requisição.
- Consulta por intervalo requer os dois limites e inclui ambos; GET sem limites mantém a listagem completa para compatibilidade.
- Ordenar listas Dia e Semana por alta, média e baixa, preservando ordem de criação em empate; não ordenar a resposta da API por importância.
- Disponibilizar navegação anterior/próxima semana em blocos de sete dias e atalho para esta semana, para percorrer a agenda.
- Não oferecer edição da data depois da criação: o pedido define escolha da data inicial, enquanto apenas a importância é explicitamente editável depois.
- Não há permissões no produto atual; os testes de aceite da API são HTTP com aplicação Nest isolada, não uma jornada Playwright.
- A data de compatibilidade para POST legado é derivada em UTC, nunca apresentada como o dia local do navegador; o contrato final não aceita inferência de data no servidor.
- Para respeitar o limite de quatro telas, o estado próprio de cada spec (por exemplo, atrasadas em hoje) será combinado com “com dados”; cada um dos até quatro estados será capturado nos quatro pares de tema e largura.
