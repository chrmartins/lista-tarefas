# Regras de design

Regras visuais e de interação da lista de tarefas, cada uma com o motivo. Leia antes de criar ou mudar UI em `apps/web`. Os tokens ficam em `apps/web/src/app/globals.css` (`:root`); as regras das tarefas, em `apps/web/src/domains/todos/todos.css` (todo CSS de domínio começa com `@reference "tailwindcss/theme.css";`, senão o Tailwind não o processa e as alternativas `@supports` de `color-mix` somem do build).

Origem de cada regra (no comentário abaixo dela):

- **dono**: decisão do dono do projeto.
- **dono, 2026-12-04**: pedido do dono depois de ver a primeira revisão ("muito poluído, com muitos botões, queria algo mais clean"), com a escolha de reestruturar a tela. O dono aprovou as telas do visual limpo em 2026-12-04.
- **revisão 2026-12**: aplicada na revisão de design com as skills `break-ui`, `mobile-native` e `apple-design` (emilkowalski/skills). O motivo dessas é *inferido* da auditoria e precisa da confirmação do dono antes de virar regra fixa.

A raiz usa `font-size: 80%`, então `1rem = 12,8 px`. Converta antes de comparar com valores em px.

## Princípio: visual limpo

- **Mostre só o que se usa a toda hora; o resto fica a um clique, em menus. Prefira controle fantasma (sem borda nem fundo) quando o texto já diz o que é; borda e fundo ficam para campos e para o que precisa de destaque.**
  Por quê: o dono achou a tela poluída, com botões demais.
  <!-- dono, 2026-12-04: "estou achando muito poluído, com muitos botões, queria algo mais clean" -->
- **Barra: Dia/Semana/Mês num controle segmentado (um trilho, o selecionado em caramelo); à direita, dois menus fantasmas: "Dezembro 2026" (mês e ano) e "Filtros" (status e importância). Os filtros não ficam soltos na barra.**
  Por quê: eram oito controles na barra; agora são três à vista.
  <!-- dono, 2026-12-04: escolheu "Reestruturar" -->
- **Busca: o campo "Buscar tarefas" fica sempre à vista na barra, fantasma (sem borda até o foco), logo depois do "Filtros" no HTML; no celular desce para uma linha própria, na largura toda. Com texto, os resultados (só leitura: título, data, importância em texto, "Concluída") substituem a agenda; clicar num resultado abre o Dia da tarefa. "×" e Esc limpam e voltam à agenda. Os filtros do menu "Filtros" valem para a busca e são aplicados no servidor (`status` e `priority`), nunca no cliente; com a busca aberta o menu fica à vista mesmo com zero resultados, para a pessoa poder remover o filtro.**
  Por quê: a busca vale para todas as datas, e filtrar no cliente só os 50 carregados esconderia tarefas sem avisar; o resultado só leitura evita repetir no resultado as ações que o Dia já tem.
  <!-- dono, TESTE-11 -->
- **Com algum filtro ativo e o menu fechado, o botão mostra quantos (`Filtros 2`, nome acessível "Filtros (2 ativos)").**
  Por quê: a lista pode estar filtrada sem que os filtros estejam à vista.
  <!-- revisão 2026-12 -->
- **Menus (`MenuButton`, `apps/web/src/components/menu-button.tsx`): o painel vem logo depois do botão no HTML (o Tab entra nele), abre logo abaixo do botão, fecha com Esc (o foco volta ao botão) ou com um toque fora. Use esse componente para qualquer novo menu.**
  Por quê: mesmo comportamento em todo menu, e a ordem do Tab continua sendo a ordem visual.
  <!-- revisão 2026-12 -->
- **Faixa de dias sem caixas: dia da semana, número e contagem em coluna de texto; o dia aberto é o único bloco (caramelo); hoje fica em caramelo no texto; dia sem tarefas não mostra o zero.**
  <!-- dono, 2026-12-04 (TESTE-9: sempre à vista) -->
- **No Dia, as linhas ficam coladas, sem fundo próprio, separadas por um fio fino, em vez de um cartão por tarefa.**
  Por quê: dezenas de cartões separados viram ruído visual; sem bloco, a lista fica direto sobre o fundo escuro.
  <!-- dono, TESTE-13 -->
- **No Dia, as ações da linha ficam sempre à vista, com ou sem hover: Detalhes, lixeira e o selo de importância. No toque, Média/Baixa viram texto discreto. Na Semana (coluna estreita), Detalhes sem descrição e Média/Baixa continuam só no hover ou no foco.**
  Por quê: escondidas no hover, o desenvolvedor não achava Detalhes nem a importância, e a lixeira sempre visível ficava sozinha na linha (TESTE-9).
  <!-- dono, 2026-12-04 (reestruturar) -->
- **Nova tarefa: o campo em destaque com o Adicionar caramelo dentro dele, no fim (no HTML, logo depois do campo); abaixo, numa linha discreta, data e importância fantasmas.**
  <!-- dono, 2026-12-04 (reestruturar) -->
- **O cabeçalho (título e status da API) usa o mesmo recuo lateral do cartão: o título começa alinhado ao conteúdo e o status termina na borda direita dele.**

## Componentes de base

- **Botões, campos, caixa de seleção e avisos vêm de `apps/web/src/components/ui/`: `Button` (variantes `add`, `filter`, `ghost`, `destructive`; tamanho `icon`), `Input`, `Select`, `Textarea`, `Checkbox` e `Alert` (`data-slot` em cada um; o papel do aviso vem da prop `role`). Eles dão borda, raio, cor e fundo; o `todos.css` guarda só o que é da tela (layout, foco, toque, hover, `:active`). Não repita no CSS o que a utilidade do componente já declara.**
  Por quê: o estilo fica numa fonte só; regra sem camada vence a utilidade do Tailwind, então uma declaração repetida no CSS esconde uma mudança feita no componente.
  <!-- TESTE-12 -->

## Superfícies

- **Tema único escuro. Fundo da página e do cartão principal `#161616` (`--color-backdrop`); faixa de dias, Semana, Mês e busca em `#2B3042` (`--color-surface`); campos em `#444D61` (`--color-field`).**
  Por quê: o app não tem tema claro; no Dia as tarefas ficam direto sobre o fundo, sem bloco azul, borda nem sombra no cartão.
  <!-- dono, TESTE-13 -->
- **Hover da linha no Dia: cinza neutro discreto (`--color-ink` a 8% sobre `--color-backdrop`, cerca de `#262626`). Semana, Mês, busca e menus seguem com `--color-surface-hover`.**
  Por quê: o azul do hover destoava das linhas sem fundo sobre `#161616`; o cinza mantém texto e ícones acima de AA.
  <!-- dono, TESTE-13 -->
- **Cantos de 6 px (`--radius-sm`) em controles, tarefas da Semana e painéis; no Dia as linhas são retas (ver "No Dia, as linhas ficam coladas" acima). Pílula (`999px`) só nos selos de importância.**
  Por quê: um raio só deixa a interface coesa; a pílula marca o selo como coisa diferente de um botão.
  <!-- dono -->
- **O cartão principal não tem margem lateral própria no celular (≤ 480 px): a margem fica só na página.**
  Por quê: o cartão tem a cor do fundo, então a margem dele era espaço morto que tirava ~20 px da lista.
  <!-- revisão 2026-12 -->

## Cor

- **Texto `#E4DED8` (`--color-ink`); secundário `#939DA3` (`--color-muted`). Destaque caramelo `#B99B7D` com texto `#212433`; hover `#C0A68C`. Bordas de controle `#717A8D` (`--color-line`).**
  Por quê: paleta escolhida pelo dono; todas as combinações passam AA.
  <!-- dono -->
- **Contraste AA sempre: texto 4,5:1 (3:1 a partir de 24 px); borda de controle, ícone funcional e foco 3:1, medidos contra o fundo sólido real.** Coberto pelo teste `apps/e2e/tests/acessibilidade.spec.ts` (CA-11).
  Por quê: é o mínimo para quem enxerga pouco ou usa a tela no sol.
  <!-- dono -->
- **Importância nunca só por cor: a Alta leva ▲ (selo, faixa de dias e Mês). Estado selecionado leva uma marca (✓ no filtro).**
  Por quê: quem não distingue cores precisa de outro sinal.
  <!-- dono -->
- **Use os tokens de `:root`, não hex solto.** (Ainda há hex soltos no botão Detalhes e no painel de edição, `#7b8498`, `#8791a6`, `#262b3c`, e `#111` nas opções do select: virar token é trabalho pendente.)
  Por quê: a paleta muda num lugar só.
  <!-- revisão 2026-12 -->

## Tipografia

- **Fonte do sistema estilo Apple: `-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "Segoe UI", sans-serif` (`--font-ui`).**
  Por quê: a fonte do sistema já traz o ajuste óptico e de espaçamento de cada tamanho.
  <!-- dono -->
- **Peso máximo 600. Nunca `font-bold`, `700` ou `750`.**
  Por quê: decisão do dono; hierarquia vem de tamanho e cor, não de peso pesado. (A revisão trocou os 700/750 que sobravam nos botões e no Salvar.)
  <!-- dono -->
- **Rodapé do painel de detalhes em 11 px (`0.86rem`), rótulos e valores no mesmo tamanho e peso.**
  <!-- dono -->
- **Pendente de decisão do dono: a descrição do painel está em 14,4 px (`1.125rem`) e a spec pedia 12 px. Não mude sem a decisão.**
  <!-- dono, pendente -->
- **Texto em caixa-alta pequena (dias da semana na faixa e no Mês) leva `letter-spacing: 0.04em`.**
  Por quê: letras maiúsculas pequenas ficam grudadas sem espaçamento positivo.
  <!-- revisão 2026-12 -->
- **Contagens visíveis usam `toLocaleString('pt-BR')` (1.284, não 1284) e `font-variant-numeric: tabular-nums`.**
  Por quê: separador de milhar do português e números que não pulam de largura.
  <!-- revisão 2026-12 -->

## Espaçamento e layout

- **Barra única no topo (Dia/Semana/Mês e os menus de mês/ano e Filtros), faixa de dias, campo de nova tarefa em destaque e lista larga (~1200 px, `94rem`).**
  <!-- dono -->
- **Controles da mesma linha têm a mesma altura (~45 px no formulário e na faixa; `2.55rem` na barra).**
  Por quê: alturas diferentes lado a lado parecem desalinhadas.
  <!-- dono -->
- **Setas dos selects a 0,9rem da borda direita (seta própria, `padding-right: 2.6rem`).** Se o texto não couber, alargue o select ou deixe-o descer de linha; não aproxime a seta.
  Por quê: a seta nativa ficava colada na borda.
  <!-- dono -->
- **A ordem do HTML é a ordem visual (e a do Tab). Nunca reordene com `order`, `grid-area`/`grid-row` explícitos ou `display: contents`.** No celular a barra quebra em linhas na ordem do HTML: Dia/Semana/Mês na largura toda e, abaixo, os dois menus.
  Por quê: quem navega por teclado ou leitor de tela segue o HTML; se a tela mostra outra ordem, o foco "pula". A revisão tirou o `display: contents` que reordenava a barra no celular.
  <!-- dono (regra da tarefa) + revisão 2026-12 -->
- **A linha da tarefa é uma grade `caixa | título | ações` (`grid-template-columns: auto minmax(0, 1fr) auto`). O título fica sempre na coluna flexível; selo de atraso e painel de detalhes ficam embaixo, a partir da coluna do título.** Na Semana (coluna estreita) as ações descem para baixo do título.
  Por quê: com `flex-wrap`, um título longo ia para uma linha sozinho, separado da caixa e das ações; na Semana, o título ficava com ~20 px e quebrava letra por letra. No HTML, as ações vêm logo depois do título e antes do selo de atraso, para a ordem do HTML ser a visual.
  <!-- revisão 2026-12 -->
- **O título da tarefa é texto direto do `<li>` (sem `<span>`).** Agrupe outros elementos se precisar (como `.todo-actions`), não o título.
  Por quê: o teste CA-3 lê o título pelos nós de texto diretos do item.
  <!-- revisão 2026-12 -->
- **Textos longos quebram (`overflow-wrap: anywhere`), não são cortados: título da tarefa, descrição, mensagens de erro. A descrição rola dentro do painel (até 70% da altura da tela) com o rodapé fixo.**
  Por quê: o título identifica a tarefa e precisa aparecer inteiro.
  <!-- revisão 2026-12 (conferido com título de 200 caracteres e descrição de 50.000) -->

## Movimento

- **Toda animação some com `prefers-reduced-motion: reduce`.** Coberto pelo teste CA-10.
  <!-- dono -->
- **Resposta ao apertar, não ao soltar: botões têm `:active` com `scale(0.97)` em 100 ms `ease-out`.**
  Por quê: o retorno no toque (e não no clique completo) faz o controle parecer imediato.
  <!-- revisão 2026-12 -->

## Interação

- **Foco de uma linha só: contorno de 2 px caramelo sobre a própria borda do campo (`outline-offset: -1px`), como no campo de nova tarefa.**
  Pendente: o resto dos controles ainda usa contorno de 3 px afastado (`outline-offset: 2–3px`). Unificar é decisão do dono (a regra vale para todos ou só para campos?).
  <!-- dono -->
- **Excluir tarefa é só a lixeira da linha (no Dia, ao lado de Detalhes, sempre à vista, fantasma e vermelha no hover). Abre uma confirmação por tarefa (`alertdialog` "Excluir esta tarefa?", foco em Cancelar, Esc cancela): com o painel de Detalhes aberto, no rodapé dele, no lugar de Editar; fechado, logo abaixo da linha, alinhada à direita (sob as ações da linha). O painel não tem botão Excluir próprio.**
  Por quê: a exclusão pede confirmação, e o aviso seguinte oferece Desfazer por um tempo curto (regra abaixo); com botão no painel e lixeira, a tela tinha três "Excluir" e duas confirmações podiam abrir juntas.
- **Depois de excluir, o aviso "Tarefa excluída." (`role="status"`, acima da lista) traz um botão de texto Desfazer. Só a última exclusão pode ser desfeita (outra substitui o aviso). O aviso some em 8 s, mas hover ou foco dentro dele pausam o relógio e, ao sair, ele recomeça com 8 s inteiros; some de qualquer jeito 50 s depois da exclusão. Falha ao desfazer: `role="alert"` no próprio aviso (rede/5xx mantêm o botão; 4xx encerra o aviso).**
  Por quê: a exclusão é lógica e o servidor só restaura por 60 s; o teto de 50 s deixa folga para relógio e latência, para nunca oferecer um Desfazer que o servidor recusaria. A pausa evita o aviso sumir enquanto a pessoa lê ou chega ao botão. O botão é fantasma na cor de destaque (contraste AA, alvo de 36 px) para não competir com a lista.
  <!-- TESTE-9 -->
- **Estados de hover só dentro de `@media (hover: hover) and (pointer: fine)`.**
  Por quê: no toque, o navegador aplica o `:hover` no primeiro toque e ele gruda até tocar em outro lugar.
  <!-- revisão 2026-12 -->
- **Campos, selects e textareas com 16 px ou mais em telas de toque (`@media (pointer: coarse)`), inclusive os selos de importância. Nunca use `maximum-scale=1` nem `user-scalable=no`.**
  Por quê: abaixo de 16 px o iOS dá zoom na página ao focar o campo e não volta. Travar o zoom é falha de acessibilidade.
  <!-- revisão 2026-12 -->
- **Alvos de toque: selo e botão Detalhes com 32 px no toque; botões do painel com 36 px. Nunca menos de 24 px. Controles escondidos com `opacity: 0` só valem para mouse (hover): no toque, nada fica invisível e tocável ao mesmo tempo.**
  Por quê: 24 px é o mínimo da WCAG 2.5.8; 32–36 px cabe na linha sem espremer o título no celular.
  <!-- revisão 2026-12 -->
- **Base de toque global: `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation` nos controles e `user-select: none` só em botões (nunca no `body`).**
  Por quê: tira o lampejo cinza e a espera do toque duplo; o texto das tarefas continua selecionável.
  <!-- revisão 2026-12 -->
- **Viewport com `viewport-fit=cover` e o conteúdo afastado com `env(safe-area-inset-*)`; `theme-color` `#161616`; altura com `dvh` (e `vh` de reserva).**
  Por quê: sem isso o conteúdo encosta no entalhe ou some sob a barra do navegador, e `100vh` passa da tela visível no celular.
  <!-- revisão 2026-12 -->
- **Descrição em texto puro; só `http(s)` vira link (abre em nova aba com `rel="noopener noreferrer"`).**
  Por quê: segurança e previsibilidade; nada de HTML do usuário.
  <!-- dono -->
- **Remanejar tarefa por arrasto: no Dia e na Semana, segurar e mover (`> 6 px`) a própria linha da tarefa (sem alça extra) abre uma ficha flutuante compacta (`max-width: 19rem` ≈ 240 px, título em 1 linha + destino ao vivo como `→ sex, 11/12`), em vez do fantasma gigante da linha inteira; a linha original vira um slot tracejado reservado até soltar; ao soltar em outro dia, a ficha voa e encolhe até o destino (que dá um pulso discreto) e a `plannedDate` muda sem copiar (no Dia, a tela permanece no dia aberto); soltar fora ou apertar `Esc` devolve a ficha suavemente à linha.** Tudo sem movimento em `prefers-reduced-motion: reduce`, e sem interceptar o toque (`pointerType === 'touch'`) para preservar a rolagem da lista no celular.
  Por quê: o print nativo da linha de ~1200 px encobria a tela; a ficha compacta mostra o destino ao vivo, mantém o lugar reservado para cancelar sem susto e permite remanejar várias tarefas seguidas sem sair do dia aberto.
  <!-- dono, 2026-12-10 -->

## Texto da interface

- **Nomes e mensagens em português; erros visíveis com `role="alert"`.** (Ver `AGENTS.md` e a skill `acessibilidade`.)
  <!-- dono -->
