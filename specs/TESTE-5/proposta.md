# Layout da agenda em "faixa de dias"
Card: TESTE-5
Base: 2780dc8a313301898b6a378cba106b710582a7af
Tipo: refatoração
Aprovação visual: sim

## Contexto

A agenda empilha título, rótulos, navegação, seletor de mês, formulário e filtros numa coluna estreita (48 rem no Dia), o que deixa a tela alta e tumultuada. O card pede reorganizar só a tela, mantendo comportamento e acessibilidade (as fontes e a paleta mudaram depois, por decisão do desenvolvedor: app só escuro, sem tema claro). O que é novo é a faixa de dias (7 botões da semana do dia aberto, com contagem e marca de alta pendente); o resto é rearranjo.

## O que muda

De cima para baixo:
1. Cabeçalho compacto: "Lista de tarefas" à esquerda, status da API à direita (some o kicker "ROTINA COM MAIS LEVEZA", a marca ✳, o "UM PASSO DE CADA VEZ" e o "O que vamos fazer?").
2. Barra numa linha: Dia/Semana/Mês à esquerda; à direita, filtros Todas/Pendentes/Concluídas e de importância e, na ponta, o seletor de mês/ano.
3. Faixa de dias (só na visão Dia): segunda a domingo da semana do dia aberto, cada um com dia da semana, número, quantidade de tarefas e marca de alta pendente; dia aberto destacado; clique abre o dia; setas de semana anterior/seguinte e "Hoje" junto da faixa. A navegação por dia atual (Dia anterior, data, Próximo dia, Hoje) continua no mesmo bloco, compacta. Os quatro botões de navegação (Dia anterior, Próximo dia, Semana anterior, Próxima semana) ficam só com ícone, com o nome atual no `aria-label`; "Hoje" mantém o texto.
4. Campo de nova tarefa numa linha: texto em destaque com placeholder "O que você vai fazer na <dia>?", data planejada e importância como dois botões pequenos (os mesmos controles de hoje, estilizados), e Adicionar.

O DOM passa a ter a ordem visual (barra, faixa e navegação, campo, lista), sem reordenar por CSS, e a ordem do Tab a segue. Isso muda a ordem de Tab de hoje (campo antes dos filtros); é mudança intencional de layout.
5. Lista embaixo, na largura toda: checkbox, título, "Atrasada desde …" e selo de importância à direita.

Largura útil até ~94 rem (~1200 px, pois a raiz usa font-size 80%) em todas as visões (some a regra que só alarga Semana e Mês). Semana: 7 colunas lado a lado no desktop. Mês: grade na largura toda, sem faixa. Celular (375 px): barra em duas linhas (Dia/Semana/Mês e mês/ano em cima; filtros e importância embaixo), faixa rolando na horizontal, campo e lista embaixo.

Para contar os dias da faixa na visão Dia, a faixa consulta a semana (`GET /api/todos?from&to`, mesma chave de cache da visão Semana), sem bloquear nem mudar o estado da lista do dia.

## Fora do escopo

Mudar textos de erro, regras de filtro, atrasadas, criação, ordenação, API e contratos. Faixa na Semana e no Mês. Novo seletor de data ou de importância (ficam os controles nativos atuais, só estilizados). Instalar Playwright (já existe).

## Critérios de aceite

- **CA-1** Dado o comportamento atual da agenda, quando a tela é reorganizada, então toda a suíte existente passa sem mudar expectativas, com a única exceção da ordem de Tab de `acessibilidade.spec.ts › CA-12` (ver CA-8): Vitest em `apps/web/src` (inclusive `agenda-*.test.tsx`, `todos-*.test.tsx`, `api-status.test.tsx`) e Playwright (`CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)`, `QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo`, `a página inicial carrega e enxerga a api pelo rewrite`, e em `acessibilidade.spec.ts` os CA-3, CA-10 e CA-11, e o CA-12 com a nova ordem de Tab)
- **CA-2** Dado o Dia aberto, quando a faixa é exibida, então mostra sete botões de segunda a domingo da semana do dia aberto, cada um com dia da semana, número do dia e quantidade de tarefas, e a semana vira corretamente na virada de ano
- **CA-3** Dado um dia com tarefa de alta importância pendente, quando a faixa é exibida, então o dia tem marca acessível de alta pendente, não aparece se a alta está concluída, e a contagem usa só a data planejada de todas as tarefas, sem filtros nem projeção de atrasadas, e não muda ao trocar filtros
- **CA-4** Dada a faixa, quando a pessoa clica num dia, então abre a visão Dia nessa data, com os filtros já escolhidos mantidos, e o dia aberto fica destacado (`aria-pressed`) e o de hoje identificado (`aria-current="date"`)
- **CA-5** Dada a faixa, quando a pessoa usa as setas de semana ou "Hoje", então a faixa vai 7 dias para trás ou para frente ou volta à semana de hoje, mantendo o dia da semana aberto e o dia aberto passa a ser a data resultante
- **CA-6** Dadas as visões Semana e Mês, quando são exibidas, então não há faixa de dias; em Semana continuam os 7 dias em colunas e em Mês a grade mensal
- **CA-7** Dada a faixa sem a consulta da semana pronta (carregando ou com falha), quando a tela é exibida, então os dias aparecem sem contagem nem marca, a lista do dia segue seu próprio estado (carregando, erro ou dados) e o erro da faixa não vira alerta; ao criar ou concluir uma tarefa a contagem da faixa se atualiza
- **CA-8** Dado o campo de nova tarefa, quando um dia está aberto, então o placeholder diz "O que você vai fazer na quinta?" com o dia da semana aberto (com "no" para sábado e domingo), o nome acessível continua "Nova tarefa" e a ordem de Tab segue a ordem visual: Dia/Semana/Mês, filtros Todas, Pendentes, Concluídas, Filtrar importância, mês e ano, navegação e faixa de dias, Nova tarefa, Data planejada, Importância, Adicionar, lista (provada em `acessibilidade.spec.ts › CA-12`, com a expectativa atualizada)
- **CA-9** Dado o desktop, quando a agenda abre em qualquer visão e tema, então o cabeçalho é compacto, a barra de navegação e filtros cabe numa linha (filtros à direita), o campo de nova tarefa tem destaque, a lista ocupa a largura e o conteúdo tem até ~1200 px (visual)
- **CA-10** Dado o celular de 375 px, quando a agenda abre, então a barra quebra em duas linhas, a faixa rola na horizontal sem estourar a página, e campo e lista ficam embaixo (visual; o limite sem overflow horizontal continua provado por `acessibilidade.spec.ts › CA-3`)
- **CA-11** Dado o tema escuro único, quando a agenda é exibida, então cores seguem a paleta dos tokens (fundo #212433, superfícies #2B3042, campos #444D61, destaque #B99B7D, borda #717A8D nos controles) e a tipografia é a pilha do sistema estilo Apple, inclusive o destaque do dia aberto e a marca de alta na faixa (visual; contraste provado por `acessibilidade.spec.ts › CA-11`, só no escuro)

## Decisões do desenvolvedor

- Opção "faixa de dias", cabeçalho compacto, barra numa linha, largura de ~1200 px, comportamento intocado (card).
- Os testes atuais passam sem mudar expectativas; teste novo só para a faixa (card).
- Aprovação visual: sim; telas `antes/` da base e `depois/` (card).
- A ordem do Tab segue a ordem visual e o DOM passa a ter essa ordem (substitui a decisão de manter a ordem do DOM).
- A expectativa de `acessibilidade.spec.ts › CA-12` é atualizada para a nova ordem: mudança intencional de layout, autorizada pelo desenvolvedor, não afrouxamento do teste (as demais verificações do teste ficam).
- Botões Dia anterior, Próximo dia, Semana anterior e Próxima semana só com ícone, com o nome atual no `aria-label` (os testes continuam achando pelo nome); "Hoje" mantém o texto.
- Visual aprovado: CA-9 a CA-11 (autorização expressa do desenvolvedor).
- Selo Alta da lista com o ▲ como na faixa e no Mês: aplicado por CSS (imagem de fundo do select), sem mudar valores nem nomes acessíveis; contraste #212433 sobre #B99B7D mantido.
- Rótulo visível "Filtrar importância" sai também no desktop (só `sr-only`); "Importância: todas" já se explica e o nome acessível continua.
- Largura máxima de ~1200 px, que com a raiz em font-size 80% são ~94 rem (não 75 rem).
- Faixa de dias só na visão Dia.
- Rótulos "Mês" e "Ano" só para leitor de tela (`sr-only`), para o seletor alinhar com Dia/Semana/Mês e os filtros; nomes acessíveis iguais (parada de aprovação).
- Seletor de mês e ano na ponta direita da barra, depois dos filtros (bloco à direita: filtros + mês/ano); Dia/Semana/Mês ficam à esquerda. O DOM segue a ordem visual e a expectativa de Tab de `acessibilidade.spec.ts › CA-12` foi atualizada: mudança intencional de layout, autorizada, sem afrouxar foco visível, Enter, Espaço e filtros.
- Cantos menos arredondados: raio de 6 px em campos, botões (inclusive Dia/Semana/Mês e filtros, que deixam de ser pílula), dias da faixa e tarefas; 12 px no cartão principal; selos de importância seguem em pílula. Usa os tokens `--radius-sm` e `--radius-lg`.
- Na Semana, "Semana anterior" e "Próxima semana" só com ícone e nome no `aria-label`; "Esta semana" mantém o texto (parada de aprovação).
- Na coluna da Semana, checkbox e título da tarefa concluída ficam na mesma linha (item em grade: checkbox, título e selo na primeira linha; "Atrasada desde" embaixo do título) (parada de aprovação).
- Seletores de mês e ano com a mesma altura (2,55 rem) dos botões e do filtro de importância da barra, no desktop e no celular, para acabar com os degraus.
- No celular, mês e ano vão para a primeira linha, ao lado de Dia/Semana/Mês, e os filtros com a importância ficam na segunda; o seletor de mês encolhe (5,6 rem) e o ano (3,4 rem), sem overflow, via CSS (`display: contents`), sem mudar o DOM nem a ordem do Tab. Na segunda linha o texto "Filtrar importância" some da vista (nome acessível mantido) para caber.
- Data e importância continuam `input type="date"` e `select` nativos, estilizados como botões pequenos.
- A faixa faz um GET extra da semana, com a mesma chave de cache da visão Semana.
- Nomes acessíveis da faixa evitam as palavras hoje, pendentes, todas e concluídas, para não colidir com localizadores por trecho.

- Fontes: troca da pilha por `-apple-system, BlinkMacSystemFont, "SF Pro Text", var(--font-inter), "Segoe UI", sans-serif`, com a Inter carregada por `next/font/google` como fallback; isto substitui a diretriz original do card de manter as fontes, por decisão do desenvolvedor.
- Títulos também na pilha SF (sem serifa), peso 600; a fonte com serifa (`--font-display`) foi removida.
- Peso máximo 600: todo peso acima de 600 (650, 700, 750, 850) virou 600.
- `select` e `input` herdam a fonte (`font: inherit`).
- Só no celular, o Tab difere da ordem visual (mês/ano na primeira linha, mas depois dos filtros no DOM): aceito pelo desenvolvedor.
- No filtro de importância, a opção "Todas" passa a aparecer como "Importância: todas" (valor interno `Todas` inalterado), para não confundir com o botão "Todas" quando o rótulo está oculto; nenhum teste usava o texto da opção.

- Paleta (substitui "cores inalteradas" do card): app SEMPRE escuro, blocos preenchidos. Fundo #212433; superfícies (tarefas, dias da faixa, botões inativos, status da API) #2B3042; campos e filtro ativo #444D61; texto #E4DED8, secundário #939DA3 (só sobre #212433 e #2B3042), placeholder #C9C3BE; destaque #B99B7D com texto #212433 (Adicionar, dia aberto, Dia/Semana/Mês ativo, checkbox marcado, foco); "atrasada desde" em #B99B7D; selos Alta #B99B7D/#212433, Média #444D61/#E4DED8, Baixa #212433/#939DA3; cantos 6 px, selos em pílula, cartão 12 px.
- Tema claro removido: tokens claros, `prefers-color-scheme` e o gradiente do fundo saíram; `color-scheme: dark` fixo. `acessibilidade.spec.ts` (CA-11, CA-12, CA-10) e `telas.spec.ts` passam a rodar só no escuro (telas: 24 imagens em vez de 48); o CA-11 mantém limiares e elementos, e a cor esperada do cartão no CA-10 passou a rgb(33, 36, 51).
- Contraste (opção 1): borda de 1 px em #717A8D só nos controles (campos, botões inativos Dia/Semana/Mês, filtros, setas, Hoje, dias da faixa e do mês). Medido: 3,04:1 sobre #2B3042 e 3,57:1 sobre #212433. Tarefas e cartão sem borda; o checkbox usa contorno #939DA3 (4,73:1); elementos em destaque não têm borda extra.

## Decisões tomadas sem consulta

- Mantidos "Dia anterior", "Próximo dia", "Hoje" e a `<time>` do dia (nav "Navegação do dia"), pois a jornada e os testes atuais os usam; as setas da faixa se chamam "Semana anterior" e "Próxima semana" (único por visão, sem colidir com a nav da Semana, que não aparece junto).
- Rótulos "Nova tarefa", "Data planejada" e "Importância" viram texto só para leitor de tela (`sr-only`); os nomes acessíveis e os localizadores dos testes não mudam.
- Filtros continuam aparecendo só quando há tarefas (como hoje) e fora do Mês; "Minha lista" e o contador de tarefas ficam, discretos.
- Nome acessível dos botões da faixa no formato "quinta-feira, 01/01/2026: 3 tarefas, com tarefa de alta importância pendente"; contagem e número visíveis em `aria-hidden`.
- Testes antigos cujo mock de `fetch` não aceite a GET extra da semana só têm o preparo ajustado (registrar aqui na implementação).
- Telas: reaproveita o gerador atual (Dia, Semana e Mês × vazia, com tarefas, carregando, erro × 2 temas × 2 larguras), sem estado novo, para comparar antes/depois.
- Implementação: mocks de `fetch` que contam ou sequenciam chamadas (`todos-ajustes`, `todos-race`, `todos-panel` CA-3 e `agenda-navegacao` CA-1) passam por `withoutWeekStrip` (em `test-utils.tsx`), que responde à GET extra da semana à parte; só o preparo mudou, nenhuma expectativa.
- Ordem de Tab: Dia anterior, Próximo dia, Hoje, Semana anterior, sete dias, Próxima semana, depois o campo; em `acessibilidade.spec.ts › CA-12` a Importância recebe `focus()` direto após a Data planejada (o campo de data tem vários segmentos de Tab no Chromium, como o teste já fazia).
- Paleta: erros e "API indisponível" mantêm o vermelho escuro de antes (#FFAAA0 sobre #482B29), pois a paleta não define cor de erro. O "▲" do pedido foi aplicado à marca "▲ alta" da faixa e do mês (fundo #B99B7D, texto #212433); o selo Alta da lista (`select` nativo) ganhou o ▲ depois, por CSS (ver Decisões do desenvolvedor). Hover e dia de hoje usam #363A4B e #C0A68C (misturas fixas em hex, pois o CA-11 lê cores em RGB). 
