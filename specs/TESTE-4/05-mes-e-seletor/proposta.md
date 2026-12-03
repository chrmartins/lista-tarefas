# Calendário mensal e seletor de mês/ano
Card: TESTE-4
Base: 0ae31becf15055580820e2d598749401f9ba1c87
Aprovação visual: sim

## Contexto

Com Dia, atrasadas e Semana implementados, falta a visão geral mensal e uma navegação direta de período. A API oferece consulta por intervalo e os stores Zustand guardam data, visualização e filtros. O desenvolvedor determinou que totais mensais ignoram filtros, atrasadas contam somente na data gravada e selecionar qualquer mês/ano abre a visão Mês desse período.

## O que muda

- Acrescentar calendário Mês com contagem de tarefas totais e concluídas por data planejada e indicador de pelo menos uma tarefa de alta importância pendente.
- Não aplicar filtros de status/importância às contagens e indicadores do calendário; atrasadas aparecem apenas na data planejada original e não são duplicadas em hoje.
- Permitir clicar em um dia para abrir Dia nessa data.
- Disponibilizar seletor de mês e ano em Dia, Semana e Mês. A escolha de qualquer período válido abre Mês daquele mês/ano, sem limite arbitrário imposto pelo produto.
- Oferecer navegação de mês anterior/próximo e estados de carregamento, erro e sem tarefas.

## Fora do escopo

Contagens de tarefas atrasadas projetadas, contagem filtrada, edição de tarefas dentro da célula mensal, visão anual, compromissos com hora, limites de anos definidos pelo produto, persistência durável e novas permissões. Não instalar Playwright.

## Critérios de aceite

- **CA-1** Dada qualquer visualização, quando o seletor de mês e ano recebe um período válido, então abre a visão Mês desse período, inclusive para 1999 e 2101, sem limitar, recusar nem ajustar esses anos, e está acessível também em Dia, Semana e Mês.
- **CA-2** Dado um mês com tarefas de diferentes status/prioridades e filtros ativos, quando o calendário mensal é exibido, então cada dia mostra total e concluídas com base apenas na data planejada gravada, sem aplicar qualquer filtro nem contar projeções de atrasadas em hoje; os números permanecem iguais quando os filtros mudam.
- **CA-3** Dado um dia do mês com pelo menos uma tarefa alta pendente, quando o calendário é exibido com qualquer combinação de filtros, então esse dia recebe indicador acessível de alta pendente derivado de todas as tarefas do dia; tarefas altas concluídas não ativam o indicador e filtros não o removem.
- **CA-4** Dado um dia do calendário, quando a pessoa o seleciona, então abre a visão Dia para essa data e aplica nela os filtros de status/importância já selecionados.
- **CA-5** Dada consulta mensal vazia, carregando ou com falha, quando a tela é exibida ou a resposta termina, então comunica o estado correto sem confundir mês vazio com falha; ao navegar entre meses, uma resposta antiga não substitui o mês atual.
- **CA-6** Dado o calendário mensal em celular e desktop, com e sem tarefas, em claro e escuro, quando a pessoa visualiza o mês, então a grade, contagens, indicador de alta e controles têm hierarquia e leitura consistentes (visual).

## Decisões do desenvolvedor

- Ver decisões do desenvolvedor em `01-api-contratos/proposta.md`; em especial, contagens não filtradas, atrasadas contadas apenas na data salva, seletor em todas as visualizações, abertura de Mês ao escolher o período e uma jornada e2e incremental compartilhada.
- Aprovação visual desta entrega: sim.
- Seletor de mês/ano: select de mês (nomes em pt-BR) e campo de ano no padrão shadcn, no lugar de `input type="month"`, que varia entre navegadores.
- Mês sem formulário, lista e filtros aceito; selo de importância na lista aprovado (afeta Dia e Semana).

## Decisões tomadas sem consulta

- Reutilizar um controle de mês/ano em todas as visualizações; a seleção substitui a visualização atual por Mês do período escolhido, conforme pedido.
- O indicador de alta pendente é derivado dos dados gravados do mês e independe dos filtros; deve ter rótulo/semântica acessível além da cor.
- Células fora do mês corrente ficam sem contagens; clicar em data do mês abre Dia nela.
- A agenda usa datas ISO de calendário válidas de quatro dígitos, sem limite de produto configurado; anos anteriores a 2000 e posteriores a 2100 são válidos, portanto testar explicitamente 1999 e 2101, além de período próximo.
- Estender a única `jornada-agenda.spec.ts` com abertura de Mês, seleção de um dia e retorno ao Dia; anos remotos, contagens sob filtros e preservação de filtros ficam em testes de componente.
- Gerar no máximo quatro estados da agenda nesta spec: mês vazio, com dados incluindo totais/concluídas e indicador de alta, carregando e erro, cada um em claro/escuro e 375×812/1280×800. Preservar os nomes dos testes de telas preexistentes. O estado com dados inclui o estado próprio do calendário; parar para aprovação visual.
- O seletor é um grupo "Mês e ano" com select "Mês" e campo "Ano" (4 dígitos; só aplica com 4 dígitos e volta ao ano aberto ao sair); a escolha abre Mês no dia 1. Anterior/próximo também vão ao dia 1. Cálculos de mês usam aritmética de texto, sem `Date`, para valer em qualquer ano de quatro dígitos.
- Na visão Mês o formulário de nova tarefa, "Minha lista" e os filtros ficam ocultos (os filtros não afetam o calendário e seguem guardados para o Dia); a página alarga como na Semana via `:has`.
- O indicador de alta é um selo "▲ alta" na célula, além do rótulo acessível do botão.
