# Agenda diária e criação com importância
Card: TESTE-4
Base: 0ae31becf15055580820e2d598749401f9ba1c87
Aprovação visual: sim

## Contexto

A tela atual em `apps/web/src/features/todos/todos-panel.tsx` apresenta uma lista única; `use-todos.ts` busca todos os dados e `filter-store.tsx` mantém apenas o filtro de status. Após `01-api-contratos`, a primeira visão da agenda deve permitir trabalhar em um dia escolhido, criar tarefa para esse dia ou outro, ordenar por importância e combinar filtros. A jornada de referência é `apps/e2e/tests/jornada-tarefas.spec.ts`; para falhas e estados assíncronos, seguir os testes de componente da feature e as correções históricas de corrida GET/POST, atualização e envio repetido.

## O que muda

- Criar visão Dia como visualização inicial, com data selecionada iniciando em hoje, navegação anterior/próximo e atalho Hoje.
- Consultar por intervalo via TanStack Query e usar Zustand para dia, visualização e filtros; preservar estados acessíveis de carregamento, erro e vazio.
- Na criação, iniciar a data planejada no dia aberto, permitir outra data e oferecer prioridade; importância começa em média.
- Nas tarefas do dia, ordenar alta, média, baixa e, dentro de cada importância, pela ordem de criação. Identificar importância sem depender só de cor e permitir alterá-la após criação.
- Combinar filtros de importância e status por interseção.
- Encerrar a compatibilidade transitória iniciada em `01-api-contratos`: a web sempre envia `plannedDate` localmente selecionada no POST, e a API remove o fallback UTC e volta a rejeitar data omitida. O servidor não infere a data local do navegador.
- Consultar documentação instalada do Next e skills locais antes da implementação.

## Fora do escopo

Visões Semana e Mês, duplicação de atrasadas em hoje, seletor global de mês/ano, persistência de filtros entre recargas, edição de data após criação, notificações, recorrência e qualquer alteração no modo de persistência da API. Não instalar Playwright.

## Critérios de aceite

- **CA-1** Dada a visão Dia, quando abre, avança, retrocede ou aciona Hoje, então mostra o intervalo da data correspondente, mantém a data selecionada visível e Hoje retorna ao dia local atual.
- **CA-2** Dado um dia aberto, quando a pessoa inicia uma tarefa, então o campo de data começa nesse dia, permite selecionar outro dia e salvar enviando essa data no POST; data vazia ou inválida é recusada com erro acessível e sem POST; a importância começa média e a pessoa pode escolher alta, média ou baixa antes de salvar; enquanto o envio está pendente, não aceita criação duplicada e libera nova tentativa após falha.
- **CA-3** Dadas tarefas do mesmo dia com importâncias diferentes, quando a lista aparece ou uma importância é alterada com sucesso, então ordena alta antes de média e baixa, mantém a ordem de criação nos empates e identifica textualmente a importância sem depender somente da cor.
- **CA-4** Dada a lista Dia, quando a pessoa combina filtro de status com filtro de importância, então somente tarefas que satisfazem ambos aparecem e a combinação sem resultados mostra estado vazio de filtro, não o vazio de agenda.
- **CA-5** Dada uma alteração de importância em andamento ou recusada pela API, quando a pessoa tenta alterar ou recebe a falha, então a ação correspondente fica bloqueada enquanto aguarda, a importância permanece no último valor confirmado em caso de falha e uma mensagem acessível informa o erro.
- **CA-6** Dada uma carga por data pendente, vazia ou com falha, ou duas navegações com respostas fora de ordem, quando a consulta termina, então a tela mostra estado de carregamento/erro/vazio apropriado e dados de uma resposta antiga não substituem o dia atualmente selecionado.
- **CA-7** Dada a visão Dia em celular e desktop e nos temas claro e escuro, quando a tela é apresentada com tarefas e filtros, então hierarquia, controles e estados da agenda permanecem legíveis e consistentes com a interface do produto (visual).
- **CA-8** Dada a conclusão da transição da `01-api-contratos`, quando um POST é enviado sem `plannedDate`, então a API responde 400 sem criar tarefa; quando a web cria uma tarefa, então envia sempre a data local selecionada, inclusive quando difere do dia aberto.

## Decisões do desenvolvedor

- Ver decisões do desenvolvedor em `01-api-contratos/proposta.md`; em particular, data de calendário local, prioridades, filtros, estado em Zustand, uma jornada e2e incremental compartilhada e o limite de quatro estados de tela.

## Decisões tomadas sem consulta

- O estado inicial da aplicação é Dia de hoje, filtros sem restrição (todos os status e importâncias) e sem persistência entre recargas.
- Os filtros de status e importância são combinados por AND; cada filtro inicia em “Todas”.
- A importância será indicada por texto acessível associado à tarefa, além de eventual codificação visual, para não depender de cor.
- A criação e edição da importância ficam na visão Dia; a data é escolhida apenas antes da criação.
- O POST da web envia a data selecionada como `YYYY-MM-DD` local sem conversão UTC; esta entrega remove o fallback transitório e deixa `plannedDate` obrigatório no contrato final.
- A jornada desta entrega acrescenta à única `jornada-agenda.spec.ts` os passos principais de navegação do Dia, criação e mudança de importância; os casos de borda ficam em testes de componente.
- Gerar no máximo quatro estados da agenda nesta entrega: vazia, com dados (incluindo as três importâncias), carregando e erro; cada estado em claro/escuro e 375×812/1280×800, com movimento reduzido e relógio determinístico. Preservar os nomes dos testes de telas já existentes. Como esta entrega cria a primeira tela de agenda, parar para aprovação visual.
- Os testes antigos mantêm seus nomes, inclusive referências à transição encerrada; os preparos usam data explícita e o novo CA-8 cobre a rejeição da omissão.
- A data local é inicializada após a hidratação, pois a página estática do Next não pode fixar o dia ou fuso do servidor no build.
- Os quatro estados de tela existentes foram reutilizados para a agenda, preservando seus nomes e evitando capturas duplicadas.
- Se a consulta de outro dia falhar, exibir o erro junto das tarefas confirmadas localmente, sem tratar a lista parcial como resultado completo.
