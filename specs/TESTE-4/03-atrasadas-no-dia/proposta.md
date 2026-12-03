# Tarefas atrasadas na visão Dia
Card: TESTE-4
Base: 0ae31becf15055580820e2d598749401f9ba1c87
Aprovação visual: sim

## Contexto

A visão Dia de `02-visualizacao-dia` consulta tarefas pela data planejada. Uma tarefa pendente em data passada precisa também ser percebida no dia atual sem alterar o dado salvo nem desaparecer do seu dia original. O histórico da feature contém bugs de reconciliação entre GET e mutações; concluir uma tarefa atrasada deve usar o PATCH confirmado e não criar uma cópia no domínio.

## O que muda

- Somente na lista do dia local atual, acrescentar tarefas pendentes com data planejada anterior ao dia atual e identificá-las com “atrasada desde <data>”.
- Consultar a lista completa sem intervalo para obter tarefas anteriores ao dia/semana; quando a consulta necessária às atrasadas estiver carregando ou falhar, Dia e Semana não exibem a lista parcial como completa: mostram carregamento ou erro acessível, respectivamente.
- Manter a tarefa e sua data planejada originais no cache/API; a aparição em hoje é uma projeção visual, não uma segunda tarefa.
- Ao concluir uma atrasada, removê-la da lista de hoje depois da confirmação e mantê-la concluída no seu dia de origem.
- Reavaliar a data local sem recarregar a página. Na virada da meia-noite, se o dia selecionado era o hoje anterior, avançá-lo para o novo hoje; se a pessoa estava em qualquer outra data, mantê-la selecionada. Recalcular atrasos sem alterar datas originais.
- Conservar ordenação e filtros da visão Dia.

## Fora do escopo

Marcador de atraso em dias diferentes de hoje, semanas sem hoje, calendário mensal, mudança da data planejada, agrupamento por quantidade de dias atrasados e qualquer alteração de API/persistência. Não redesenhar a tela nem instalar Playwright.

## Critérios de aceite

- **CA-1** Dada uma tarefa pendente com data planejada anterior a hoje, quando a visão Dia de hoje é aberta, então ela aparece uma vez com o texto “atrasada desde <data>”, sem alterar a data planejada armazenada.
- **CA-2** Dada uma tarefa pendente atrasada, quando a pessoa abre outro dia que não hoje, então ela não é injetada nesse dia e permanece disponível apenas na data original; a lista de hoje é a única que mostra o marcador de atraso.
- **CA-3** Dada uma tarefa atrasada exibida em hoje, quando sua conclusão é confirmada, então ela some da lista de hoje e aparece concluída na data planejada original; se a atualização falha, permanece pendente em hoje com sua data original.
- **CA-4** Dada a lista de hoje com tarefas atrasadas e atuais, quando status ou importância são filtrados, então a tarefa atrasada segue as mesmas regras de status, prioridade e ordenação da lista sem ser duplicada no conjunto de dados.
- **CA-5** Dada a visão Dia de hoje aberta, quando o relógio local controlado atravessa a meia-noite, então o dia selecionado acompanha o novo hoje, uma tarefa pendente cuja data planejada agora ficou no passado passa a ser projetada sem recarregar a tela e sua data original permanece inalterada; se outro dia estava selecionado, ele permanece selecionado.
- **CA-6** Dada uma visão Dia de hoje com consulta de atrasadas pendente ou falha, quando essa consulta está em andamento ou termina com erro, então a tela mostra carregamento ou erro acessível e não apresenta os dados parciais do intervalo do dia como lista completa; em sucesso, projeta os registros anteriores retornados pela consulta completa.
- **CA-7** Dado o marcador de atraso na lista do dia atual em celular/desktop e nos temas claro/escuro, quando aparece junto à tarefa, então é legível e distinguível sem encobrir seu título ou estado (visual).

## Decisões do desenvolvedor

- Ver decisões do desenvolvedor em `01-api-contratos/proposta.md`; especialmente, a marca só aparece na lista do dia de hoje e a conclusão remove a tarefa de hoje, mantendo-a concluída na data original.
- A jornada estende a única `jornada-agenda.spec.ts` com os passos de ver atrasadas em hoje e concluir; os casos de borda ficam em testes de componente.
- Aprovação visual desta entrega: sim, conforme a orientação do card.

## Decisões tomadas sem consulta

- Mostrar a data do marcador no formato local `DD/MM/AAAA`, mantendo `plannedDate` como `YYYY-MM-DD` no contrato.
- Considerar atrasada somente tarefa não concluída cuja data planejada seja estritamente anterior ao dia local atual; hoje não é atrasado.
- Exibir a tarefa de hoje uma única vez caso sua data original já seja hoje; nunca adicionar cópia ao cache nem enviar escrita por causa da projeção.
- A consulta de atrasadas usa GET sem `from`/`to`, cuja semântica contratada é lista completa; a projeção local filtra `plannedDate < hoje`. Se qualquer fonte necessária a Dia/Semana atual falhar, ocultar as listas parciais e apresentar erro; não introduzir cache alternativo como fonte de verdade.
- Na mudança de data local, somente a seleção que ainda apontava para o hoje anterior avança para o novo hoje; seleções manuais de datas passadas ou futuras não mudam.
- Fixar relógio e respostas HTTP nas telas. Gerar no máximo quatro estados da agenda nesta spec: vazia, com dados incluindo atrasadas em hoje, carregando e erro, cada um em claro/escuro e 375×812/1280×800; preservar os nomes dos testes de telas preexistentes. Haverá parada para aprovação visual conforme pedido do card. O estado próprio “atrasadas em hoje” fica combinado com “com dados” para respeitar o limite aprovado.
- A visão Semana ainda não existe nesta entrega; bloquear lista parcial e projetar atrasadas somente na visão Dia implementada, sem antecipar a spec 04.
- Ativar a consulta completa apenas na composição da página por `TodosPanel includeOverdue`, mantendo testes de componentes antigos sem uma consulta extra.
