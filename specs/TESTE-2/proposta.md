# Redesenho acessível da lista de tarefas

Card: TESTE-2
Base: b7fa421b93bc239c3af490a20efc227d3cbe15ab

## Contexto

A tela atual oferece criação, conclusão e filtros, mas usa estilos mínimos. O
card pede uma identidade visual própria e uma experiência responsiva, animada
e acessível, sem mudar os comportamentos existentes da lista.

## O que muda

- Redesenhar a página, formulário, lista, filtros, estados e indicador da API
  com tipografia, cores, espaçamentos e demais propriedades em tokens
  reutilizáveis. Criar uma direção visual coerente e original; a qualidade
  estética é sujeita também à aprovação humana.
- Aplicar tema claro ou escuro conforme a preferência do sistema, com transição
  suave quando ela mudar; manter a semântica e os nomes acessíveis existentes.
- Acrescentar skeleton, ilustrações decorativas para os dois estados vazios e
  movimentos de entrada, conclusão, filtragem e interação.
- Atender WCAG 2.2 AA aplicável à tela: além dos testes automatizados abaixo,
  revisar manualmente os requisitos que não podem ser comprovados apenas por
  automação, como legibilidade, ordem de foco e significado não dependente de cor.
- Seguir `apps/web/AGENTS.md`, as guias instaladas do Next pertinentes e as
  skills de web e testes do repositório. Usar `TodosPanel`, `useTodos`,
  `todos-race.test.tsx` e `apps/e2e/tests/todos.spec.ts` como referências.

## Fora do escopo

- Mudanças na API, contratos, regras de criação e conclusão, validação, ordem,
  filtros, retentativas, persistência em memória ou tratamento de concorrência.
- Autenticação, permissões, exclusão, edição, busca, paginação ou ordenação.
- Seletor manual ou persistência de tema; o tema segue o sistema como hoje.
- Instalação de Playwright, criação de script UI ou alteração dos registros e
  evidências de specs anteriores.

## Critérios de aceite

- **CA-1** Dada a página inicial, quando é renderizada, então apresenta uma identidade visual consistente em cabeçalho, formulário, filtros, tarefas e indicador da API, com tipografia, cores e espaçamentos definidos por tokens reutilizáveis.
- **CA-2** Dada a preferência de cores clara ou escura do sistema, quando a página abre ou essa preferência muda, então a tela aplica o tema correspondente sem perder conteúdo ou estado e, sem redução de movimento, a mudança de cores tem transição não instantânea.
- **CA-3** Dada a página com tarefas e título de 200 caracteres sem espaços, quando exibida em larguras de 320, 768 e 1440 pixels e com zoom equivalente a viewport de 320 pixels, então conteúdo e controles permanecem legíveis e utilizáveis sem rolagem horizontal da página nem truncamento do título.
- **CA-4** Dado o GET inicial pendente, quando a página carrega, então exibe skeleton e texto de carregamento acessível, mantém o formulário utilizável e substitui o skeleton pelo resultado ou erro ao terminar o carregamento.
- **CA-5** Dada uma lista vazia ou um filtro sem correspondências, quando o respectivo estado é exibido, então aparece sua mensagem distinta e uma ilustração decorativa, sem apresentar vazio durante erro de carregamento.
- **CA-6** Dada uma tarefa criada com sucesso, quando a resposta do POST chega, então ela aparece uma única vez na ordem existente com animação de entrada; uma tarefa já presente no carregamento inicial não recebe animação de criação.
- **CA-7** Dada uma tarefa exibida, quando o PATCH confirma sua conclusão, então o checkbox passa a marcado com check animado e o título recebe risco animado; ao reabrir, checkbox e título voltam ao estado pendente após confirmação.
- **CA-8** Dada uma lista com tarefas pendentes e concluídas, quando o filtro muda ou uma conclusão confirmada retira um item do filtro ativo, então a saída dos itens, a reordenação dos restantes e a mudança visual do filtro têm transição suave, terminando com apenas os itens corretos na ordem de criação e o filtro selecionado acessível.
- **CA-9** Dados botões, filtros e controles de tarefa habilitados, quando recebem hover ou são pressionados por ponteiro, então exibem feedback visual correspondente, sem executar uma ação extra nem sugerir interação em controles desabilitados.
- **CA-10** Dada a preferência `prefers-reduced-motion: reduce`, quando ocorrem mudança de tema, carregamento, criação, conclusão, filtragem ou interação, então não há animações ou transições de movimento e o mesmo conteúdo e estado final ficam disponíveis imediatamente.
- **CA-11** Dados os temas claro e escuro, quando são exibidos textos, erros, indicador da API, filtros, campos, checkboxes e foco nos estados aplicáveis, então o contraste de texto normal é no mínimo 4,5:1, o de texto grande no mínimo 3:1 e o de componentes, estados e indicador de foco contra cores adjacentes no mínimo 3:1, ressalvados controles inativos conforme WCAG.
- **CA-12** Dada a tela em qualquer tema, quando a pessoa navega apenas por teclado, então alcança formulário, filtros e checkboxes em ordem lógica, vê foco distinto, cria tarefa com Enter e opera filtros e conclusão com teclado, com nome e estado acessíveis.
- **CA-13** Dado título vazio, só espaços ou acima do limite aceito, quando a pessoa envia o formulário, então a validação existente aparece acessivelmente, o texto é preservado e nenhuma tarefa é criada; em falha de rede ou resposta não bem-sucedida do POST, o erro existente também aparece e o texto é preservado.
- **CA-14** Dados um POST ou PATCH pendente, quando ocorre uma tentativa repetida, então o respectivo controle permanece desabilitado e não há requisição duplicada; se o PATCH falhar, o estado confirmado e o título permanecem inalterados e o erro acessível é exibido.
- **CA-15** Dado o GET inicial em andamento, quando um POST ou PATCH é confirmado antes de uma resposta de GET antiga, então a reconciliação por ID preserva a escrita, sem duplicação nem reversão; se o GET falhar depois de POST bem-sucedido, o erro de carga não reaparece e a tarefa criada permanece.
- **CA-16** Dada a tela redesenhada, quando a pessoa cria, conclui, reabre e alterna entre Todas, Pendentes e Concluídas, então mantém-se o comportamento atual: atualização apenas após resposta válida, filtro inicialmente Todas, ordem de criação e resultados corretos, sem alterar as demais tarefas.

## Decisões tomadas sem consulta

- Uma entrega única é suficiente: fundamentos, componentes e testes cabem em
  até 30 tarefas e devem ser aprovados em conjunto.
- O tema segue `prefers-color-scheme`, já usado pelo CSS existente; não se
  inventa preferência persistida nem seletor que o card não pediu.
- Ilustrações são decorativas e não substituem textos nem introduzem dependência
  de rede. A escolha de fontes, paleta e ilustrações fica na implementação;
  manter fallback local, português e conteúdo/controles existentes.
- O checkbox continua controlado pela resposta do PATCH; falha não anima uma
  conclusão fictícia. Animações de saída não podem deixar itens obsoletos
  operáveis ou expostos como resultados finais; mudanças rápidas de filtro
  devem terminar no último filtro escolhido.
- Skeleton é decorativo para tecnologias assistivas; manter o texto de
  carregamento já existente. GET pode continuar carregando enquanto uma
  tarefa criada é visível, como no comportamento atual.
- Não há autenticação ou permissões na tela atual; critérios de permissão não
  se aplicam. Não se adicionam paginação ou limites de lista.
- Testes de tela usam Playwright existente em `apps/e2e`; as respostas podem
  ser controladas com `page.route()` para estados e corridas, mantendo ao menos
  a jornada principal com API real. Dados simulados isolam vazios, sem depender
  da ordem de execução da API em memória.
- Para provar animações, observar eventos ou animações/estilos computados do
  navegador com sincronização determinística, inclusive estado final; não usar
  sleeps nem apenas verificar classes. A revisão estética e a auditoria manual
  complementam, mas não substituem, testes dos critérios.
- O orquestrador informou que carregou `frontend-design`: orientação de
  identidade deliberada, tokens de cor e tipografia, layout responsivo e
  assinatura única. Esta sessão não consultou diretamente essa skill.
  Foram consultados `web-next`, `testes` e a documentação instalada do Next.
- Sob movimento reduzido, itens removidos pelo filtro não entram no estado
  transitório de saída; caso a preferência mude durante uma animação, esse
  estado é limpo, pois `animationend` não ocorre quando a animação é removida.
- Em viewport estreita, o campo deixa de usar a base flexível de 12rem na
  direção vertical: a inspeção visual mostrou altura excessiva do campo.
- A preparação visual ocorre imediatamente antes de aplicar a resposta
  validada: o POST não anima IDs já presentes e o PATCH usa o filtro atual.
  Itens em saída permanecem na ordem original até a remoção; a reordenação
  dos restantes começa então. Animações Web Animations ativas são canceladas
  ao mudar para movimento reduzido.

## Verificação automatizada e auditoria manual focada

- Segunda revisão automatizada: os quatro testes Playwright dos CA-10/CA-11
  passaram. O CA-10 observou eventos `animationstart`/`transitionrun`,
  duração computada, animações ativas e resultados finais com `reduce`,
  cobrindo tema, carregamento, criação, conclusão, filtros e hover/press. O
  CA-11 mediu texto (mínimo 4,5:1), bordas/componentes e foco (mínimo 3:1)
  contra fundos adjacentes nos temas claro e escuro, inclusive checkbox
  marcado e desmarcado e estados de hover/press. Não enfraqueceu os limites.
- Auditoria manual focada feita no Chromium compilado, com API real: em 1440
  px claro e 320 px escuro/reduced-motion, inspecionei visualmente hierarquia,
  legibilidade, quebra de conteúdo, filtros, estado da API, tarefa concluída
  (check e risco, sem depender só de cor) e foco visível no checkbox. No
  viewport de 320 px, `scrollWidth` e `clientWidth` foram ambos 320. A ordem
  de Tab observada foi campo “Nova tarefa”, botão “Adicionar”, “Todas”,
  “Pendentes”, “Concluídas” e checkboxes nomeados pelos títulos, todos com
  contorno de foco visível de 3 px. Foi encontrada seleção de filtro indicada
  apenas por cor; corrigida com um check visual decorativo e `aria-hidden`,
  preservando o nome acessível. A nova inspeção mostra o check e o foco do
  filtro juntos; teste CA-12 valida indicador e nome acessível nos dois temas.
  Também confirmei 768 px sem overflow horizontal; o teste CA-3 cobre 1440 px.
  Tarefa concluída mostra check e risco, e o status da API tem texto.
- Evidências visuais locais descartáveis: `apps/e2e/test-results/manual-review-light-1440.png`
  e `apps/e2e/test-results/manual-review-dark-320-keyboard.png` (ignoradas pelo
  Git). Automação CA-3 cobre também 768 px e reflow; este exame visual manual
  não substitui a matriz automatizada.
- Limites: esta é uma auditoria manual focada nos itens listados, não uma
  avaliação integral de todos os critérios WCAG 2.2 em todas as combinações
  de navegador/tecnologia assistiva. Não foi feita validação com leitor de
  tela nem revisão por pessoa com deficiência. A aprovação estética do
  desenvolvedor continua pendente e não é alegada.
