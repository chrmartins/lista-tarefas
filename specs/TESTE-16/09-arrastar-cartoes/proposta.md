# Arrastar cartões (mouse e toque)

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904
Aprovação visual: não

## Contexto

Arrastar é o jeito principal de mover cartões: de uma raia para outra e dentro da mesma raia, com mouse e com toque, sem atrapalhar a rolagem horizontal do quadro no celular. O arrasto da agenda (`domains/todos/arrastar`) é a referência de comportamento, mas o Kanban não o importa. O menu da 07 continua sendo o caminho do teclado e do leitor de tela, e a fila de escritas da 07 garante que dois arrastos rápidos terminam na ordem do último.

## O que muda

- `domains/kanban/arrastar/`: `use-card-drag.ts` (gesto por ponteiro: limiar de 6 px no mouse; no toque, segurar ~300 ms sem mover), `drop-position.ts` (função pura: raia e índice de queda a partir da posição do ponteiro e das caixas dos cartões), `card-drag-chip.tsx` (ficha compacta com o título que acompanha o ponteiro).
- Enquanto arrasta: o cartão original vira um espaço tracejado reservado; na raia de destino aparece um espaço tracejado do tamanho do cartão no ponto onde ele vai cair; a raia sob o ponteiro ganha destaque. Soltar fora de uma raia, apertar Esc ou soltar na posição de origem devolve o cartão ao lugar, sem enviar nada.
- Ao soltar numa posição nova: otimista, pela fila da 07 (`POST /cards/:id/move`).
- Toque: rolagem horizontal do quadro com o dedo funciona normalmente (um arrasto só começa depois de segurar o cartão); ao arrastar perto da borda do quadro (e da janela, na vertical), ele rola sozinho.
- Código comum com a agenda: se o hook da agenda e o do Kanban repetirem funções puras (`clampChipPosition`, `prefersReducedMotion`, o limiar), elas sobem para `lib/drag.ts` sem mudar o comportamento da agenda (decisão abaixo).
- Jornada e2e: passo de arrastar com o mouse.

## Fora do escopo

- Arrastar raias; arrastar vários cartões; atalhos de teclado para arrastar (o menu da 07 cobre).
- Mudar qualquer comportamento do arrasto da agenda.

## Critérios de aceite

- **CA-1** Dado um cartão numa raia, quando se arrasta com o mouse e se solta sobre outra raia, num ponto entre dois cartões, então ele entra naquela posição na hora e, ao recarregar, a ordem é a mesma
- **CA-2** Dado um cartão numa raia, quando se arrasta para cima ou para baixo e se solta em outra posição da mesma raia, então a ordem muda na hora e, ao recarregar, é a mesma; a função que calcula o índice de queda acerta o início, o meio, o fim e a raia vazia
- **CA-3** Dado um arrasto em andamento, quando o ponteiro passa por uma raia, então o cartão original vira um espaço tracejado, o destino mostra o espaço tracejado onde ele vai cair, a raia sob o ponteiro fica destacada e a ficha com o título acompanha o ponteiro; com movimento reduzido nenhuma animação é criada
- **CA-4** Dado um arrasto em andamento, quando se solta fora de uma raia, se aperta Esc, ou se solta na posição de origem, então o cartão volta ao lugar, nenhum pedido é enviado e não aparece erro
- **CA-5** Dado um cartão, quando se clica sem mover mais de 6 px, então abre o diálogo; depois de um arrasto de verdade o clique residual não abre o diálogo; e apertar o botão ⋯ do cartão, o menu aberto ou o diálogo não inicia arrasto
- **CA-6** Dado o celular (toque), quando o dedo anda mais de 6 px antes de completar os 300 ms (rolagem horizontal sobre um cartão), então o arrasto não começa, o quadro rola e nenhum cartão é movido; um toque curto abre o cartão
- **CA-7** Dado o celular (toque), quando se segura um cartão por cerca de 300 ms sem mover (andando no máximo 6 px) e depois se arrasta até outra raia e se solta, então o cartão é movido para lá e o quadro não rola sozinho com o dedo durante o arrasto (só pela auto-rolagem do CA-10)
- **CA-8** Dado que a API recusa o movimento (400, 404 ou falha de rede), quando se solta o cartão, então ele volta ao lugar de antes e aparece uma mensagem de erro visível (`role="alert"`); com 404 o quadro é recarregado
- **CA-9** Dados dois arrastos seguidos e rápidos do mesmo cartão, quando as respostas chegam em qualquer ordem, então os pedidos saem na ordem e a tela termina na posição do último
- **CA-10** Dado um arrasto (mouse ou toque) com o ponteiro a menos de 48 px da borda do quadro, quando o ponteiro fica ali, então o quadro rola nessa direção até o fim ou até o ponteiro sair, para levar o cartão a uma raia fora da tela; longe das bordas o quadro não rola; perto do topo e da base da janela a página rola na vertical (acréscimo)
- **CA-11** Dado o código do web, quando se leem os imports do domínio Kanban, então nenhum arquivo importa de `domains/todos` (nem de dentro dele); e os testes do arrasto da agenda (`agenda-remanejar.test.tsx` e o CA-3 de `css.test.ts`) passam sem mudar expectativa
- **CA-12** Dado o arrasto no desktop, quando o desenvolvedor arrasta um cartão no localhost, então ficha, espaços tracejados e destaque da raia seguem o visual do arrasto da agenda e o design system atual (visual)
- **CA-13** Dado o celular (toque), quando se segura e se arrasta um item da agenda, então nenhum arrasto começa (a agenda segue sem arrasto no toque, `use-todo-drag.ts` inalterado nesse ponto)
- **CA-14** Dado o celular (toque), quando o arrasto começa depois dos 300 ms, então o cartão dá um sinal visível de "pego": atributo acessível/estado (`data-dragging="true"`, `aria-grabbed`/`aria-roledescription` ou texto no aviso `role="status"`) e estilo medido diferente do cartão em repouso (ex.: `opacity`, `outline` ou `transform` do estilo computado); sem movimento reduzido há a animação de levantar, com movimento reduzido só o estilo estático

## Decisões do desenvolvedor

- P9, aprovada com ajuste: no toque, o arrasto começa segurando o cartão por ~300 ms, sem alça. A agenda NÃO arrasta no toque (`use-todo-drag.ts` ignora `pointerType 'touch'`): isso é novo no Kanban e a agenda continua sem arrasto no toque (CA-13 guarda isso). Três regras, cada uma com critério e teste: (a) dedo andou mais de 6 px antes dos 300 ms = rolagem, sem arrasto (CA-6); (b) ao começar, o cartão dá sinal visível de "pego" (CA-14); (c) durante o arrasto o quadro não rola com o dedo, só perto da borda, para levar o cartão a uma raia fora da tela (CA-7 e CA-10).
- Agenda: podem subir para `lib/drag.ts` `clampChipPosition`, `prefersReducedMotion` e o limiar de 6 px; a agenda não muda e os testes antigos do arrasto passam sem mudar expectativa.
- Card: arrastar cartões é o jeito principal de mover, com mouse e com toque, para outra raia ou outra posição na mesma raia; enquanto arrasta aparece onde o cartão vai cair; soltar fora de uma raia devolve o cartão ao lugar; no toque o arrasto não pode atrapalhar a rolagem horizontal do quadro; o arrasto da agenda serve de referência; a ordem continua igual ao recarregar.
- Card: o arrasto da agenda não é importado pelo Kanban; se a mesma lógica servir aos dois, ela sobe para `lib/` ou `components/` sem mudar o comportamento da agenda.
- Card: dois movimentos rápidos terminam na ordem do último; ação otimista que o servidor recusa volta e mostra mensagem.


## Decisões tomadas sem consulta

- Arrasto no toque com `touchmove` não passivo (`preventDefault` só depois da ativação), `touch-action: pan-x pan-y` e `-webkit-touch-callout: none` no cartão, e `contextmenu` bloqueado durante o gesto, para o segurar não abrir o menu do sistema. No e2e o toque é simulado por CDP (`Input.dispatchTouchEvent`), porque o `touchscreen` do Playwright só toca.
- Extração para `lib/drag.ts`: apenas as funções puras `clampChipPosition`, `prefersReducedMotion` e a constante do limiar de 6 px, hoje em `use-todo-drag.ts`; os ganchos e a animação continuam em cada domínio. O comportamento da agenda não muda e os exports que `estrutura.test.ts` exige do `use-todo-drag.ts` continuam lá.
- A queda considera o ponto médio vertical dos cartões da raia (acima do ponto médio do cartão = antes dele); raia vazia = índice 0.
- Durante o arrasto o cartão fica no lugar no DOM (espaço tracejado) e a ficha é um elemento à parte no `body`, no mesmo modelo da agenda; a posição final só vai ao cache no soltar.
- Cartões de uma raia que está sendo renomeada, apagada (confirmação aberta) ou com o diálogo aberto não são arrastáveis (`isDragBlockedTarget` do Kanban).
- O arrasto de cartão não troca de raia sozinho por teclado; o teclado usa o menu da 07 (dois caminhos para a mesma ação, ambos pedidos no card; os dois passam pela mesma fila e não duplicam estado).
- A ficha só tem a animação de levantar (`Element.animate`); não há a animação de voar até o destino da agenda: o espaço tracejado já mostra o destino e o cartão aparece na hora.
- O destino também vale abaixo do último cartão de uma raia baixa (a coluna da raia, dentro da altura do quadro), porque a raia tem só a altura do conteúdo.
- O clique residual só é engolido se vier em até 500 ms do soltar, para não comer um toque legítimo depois.
- `data-card-dragging` no quadro desliga o encaixe de rolagem (`scroll-snap`) durante o arrasto, senão a auto-rolagem é puxada de volta.
