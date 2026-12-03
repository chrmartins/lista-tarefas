# Agenda semanal
Card: TESTE-4
Base: 0ae31becf15055580820e2d598749401f9ba1c87
Aprovação visual: sim

## Contexto

Após `02-visualizacao-dia` e `03-atrasadas-no-dia`, a agenda precisa mostrar a semana em sete colunas/dias e permitir filtrar as listas sem alterar a visão geral mensal futura. A API já consulta intervalos inclusivos. A orientação do desenvolvedor define especificamente como atrasadas aparecem na semana que contém hoje; o marcador continua restrito à coluna de hoje e a data original não muda.

## O que muda

- Acrescentar visão Semana, de segunda a domingo, com tarefas sob a data planejada original e navegação semanal.
- Consultar o intervalo completo de sete datas e manter estados de carregamento, erro e vazio. Na semana que contém hoje, consultar também a lista completa sem intervalo para achar tarefas anteriores à semana; enquanto qualquer consulta necessária está carregando, mostrar carregamento, e se alguma falhar, mostrar erro acessível sem exibir a outra resposta parcial como lista completa.
- Aplicar filtros de status e importância às listas da semana.
- Para a semana que contém hoje, projetar tarefas atrasadas pendentes também na coluna de hoje com “atrasada desde <data>”; conservá-las na data planejada original. Em qualquer semana sem hoje, não projetar atrasadas.
- Manter ordenação por importância e ordem de criação dentro de cada dia.

## Fora do escopo

Visão Mês e seletor de mês/ano (entrega 05), editar data planejada, arrastar tarefas entre dias, compromissos com hora e mudanças na API ou persistência. Não instalar Playwright.

## Critérios de aceite

- **CA-1** Dada a visão Semana, quando abre ou navega para outra semana, então apresenta exatamente os sete dias de segunda a domingo com tarefas nas datas planejadas originais, inclusive na transição de mês/ano.
- **CA-2** Dada uma semana com tarefas, quando a pessoa combina filtros de status e importância, então cada coluna lista somente tarefas que atendem a ambos, mantém ordem por prioridade/criação e apresenta estado vazio quando não há correspondências.
- **CA-3** Dada a semana que contém hoje e uma tarefa pendente atrasada, quando sua data original está dentro dos sete dias, então ela aparece na coluna de hoje marcada “atrasada desde <data>” e na coluna da data original; quando a data original é anterior ao início da semana, então aparece somente na coluna de hoje; semanas que não contêm hoje não projetam atrasadas em nenhuma coluna. A consulta que alimenta a projeção inclui tarefas anteriores ao início da semana, não somente o intervalo semanal.
- **CA-4** Dada uma tarefa atrasada projetada na semana atual, quando sua conclusão é confirmada, então ela some da coluna de hoje e, se a data original pertence à semana exibida, continua concluída apenas na coluna de origem; se a data original está fora da semana, não aparece em nenhuma coluna da semana atual e aparece concluída na coluna original ao navegar à semana de origem. Uma falha mantém estado pendente e projeção.
- **CA-5** Dada a consulta do intervalo semanal ou a consulta completa necessária às atrasadas quando a semana contém hoje, quando qualquer uma está carregando ou falha, então a tela mostra carregamento ou erro acessível, não apresenta dados da outra consulta como lista completa e respostas antigas não substituem a semana aberta.
- **CA-6** Dada a visão Semana com tarefas e estados vazios/carregando/erro em celular e desktop e temas claro/escuro, quando a interface é apresentada, então os sete dias e seus controles permanecem legíveis, distinguíveis e organizados (visual).
- **CA-7** Dada a semana atual aberta, quando o relógio local controlado atravessa a meia-noite, então a projeção recalcula sem recarregar e a nova data fica na coluna de hoje; se a virada também muda a semana (domingo para segunda), a semana que era atual acompanha a nova semana, mas uma semana histórica/futura escolhida manualmente permanece aberta, sem alterar a data original das tarefas.

## Decisões do desenvolvedor

- Ver decisões do desenvolvedor em `01-api-contratos/proposta.md`; em especial, filtros para Dia/Semana, regra de projeção de atrasadas na semana que contém hoje, uma jornada e2e incremental compartilhada e limite de quatro estados de tela.
- Aprovação visual desta entrega: sim.

## Decisões tomadas sem consulta

- A navegação semanal percorre blocos consecutivos de sete dias e oferece um atalho “Esta semana”.
- Na semana atual, a projeção de atraso é uma aparição adicional na coluna de hoje; o registro continua também no dia original, sem duplicação no cache ou na API.
- Para semanas que contêm hoje, a consulta completa sem limites fornece atrasadas anteriores ao início da semana; o intervalo de sete dias sozinho nunca é tratado como fonte suficiente de atrasadas. As duas consultas são necessárias para declarar a semana atual completa; falha em qualquer uma oculta dados parciais e mostra erro.
- Uma atrasada cuja origem não está na semana atual aparece somente em hoje; após conclusão, sai da projeção e só volta a ser visível concluída ao abrir a semana que contém sua data original.
- Na virada da data local, uma semana que correspondia à semana atual antes da virada acompanha a nova semana atual, inclusive na transição domingo/segunda; períodos semanais escolhidos manualmente não mudam.
- Estender a única `jornada-agenda.spec.ts` com abertura e navegação da Semana e uma tarefa atrasada na semana atual; semana sem hoje, filtros e falhas/corridas são provados em teste de componente.
- Gerar no máximo quatro estados da agenda nesta spec: vazia, com dados incluindo atrasadas em hoje, carregando e erro, cada um em claro/escuro e 375×812/1280×800, com relógio determinístico e movimento reduzido. Preservar os nomes dos testes de telas preexistentes. Combinar o estado próprio com “com dados” para cumprir o limite. Parar para aprovação visual.
