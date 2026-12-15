# Mural: arrastar, redimensionar e camada no desktop

Card: TESTE-18
Base: 752ce32a81af80a6fc51197913222301ad7a707e
Aprovação visual: não

## Contexto

No desktop com mouse, o mural é livre: a pessoa arrasta o recado para qualquer lugar e puxa o canto para mudar o tamanho, e o último mexido fica por cima (protótipo aprovado: `int-arrastar.png`, `int-redimensionar.png`, `int-menu.png`). Esta entrega traz o arrasto, a alça de redimensionar (também pelo teclado) e os itens "Mover para frente" e "Tamanho" do ⋯, tudo salvo.

## O que muda

- Hook `recado/use-note-drag.ts`: com o mouse (ou caneta), no texto do recado, o arrasto começa depois de 6 px (`DRAG_THRESHOLD_PX` de `lib/drag.ts`); o recado acompanha o ponteiro dentro do mural (sem passar das bordas esquerda, de cima e direita; para baixo o mural cresce), perde a rotação, ganha a sombra maior (`--shadow-note-lift`) e vem para a frente (`data-dragging`); ao soltar, um `PATCH { x, y }` em rem. Movimento até 6 px é clique (abre a edição); o clique residual depois de um arrasto não abre. Esc durante o arrasto devolve o recado sem pedido. Toque não inicia arrasto.
- Alça `recado/note-resize.tsx`: botão "Redimensionar recado" no canto inferior direito, 24x24 px, três riscas (texto do recado a 65% sobre o papel), `cursor: nwse-resize`, sempre à vista com mouse e a partir de 768 px. Puxar muda largura e altura livres, de 10x8 a 28x24rem, sem passar da borda direita do mural; não move nem abre a edição; ao soltar, `PATCH { width, height }`. Com o foco nela, as setas mudam o tamanho em 1rem (Shift, 4rem), descrito por "Setas mudam o tamanho em 1 rem; com Shift, em 4.", e um `aria-live` diz "Recado com 16 por 12".
- Menu ⋯ (desktop): "Mover para frente" (primeiro item; `PATCH { front: true }`) e o grupo "Tamanho" (Pequeno 11x11, Médio 14x14, Grande 20x18; o atual com `aria-pressed`), antes de "Mudar cor" e "Excluir". Se o tamanho novo passar da borda direita, o recado recua para a esquerda (`PATCH` com `x` junto).
- `lib/use-media-query.ts` (novo): `useMediaQuery(query)`, para saber se a tela é de mouse e larga (`(hover: hover) and (pointer: fine) and (min-width: 768px)`); a spec 05 usa o mesmo hook.
- `DESIGN.md`: regras do arrasto, da alça e da camada no Mural (com o porquê).

## Fora do escopo

- Grade do celular, itens de ordem e arrasto no toque (spec 05: no celular não há arrasto livre).
- Mover o recado pelas setas do teclado e rolagem automática do mural durante o arrasto (fora do card).

## Critérios de aceite

- **CA-1** Dado um recado no desktop, quando a pessoa o arrasta com o mouse por mais de 6 px e solta, então ele acompanha o ponteiro, fica por cima dos outros durante o arrasto, um `PATCH` leva `x` e `y` em rem e a camada nova, e depois de recarregar ele continua no lugar e por cima
- **CA-2** Dado um recado, quando o mouse anda até 6 px entre apertar e soltar, então nada se move e a edição abre; depois de um arrasto de verdade, o clique residual não abre a edição
- **CA-3** Dado um recado sendo arrastado, quando o ponteiro passa da borda esquerda, de cima ou da direita do mural, então o recado para na borda; levado abaixo do fim, o mural cresce até ele; Esc durante o arrasto devolve o recado ao lugar de antes sem pedido (acréscimo no Esc)
- **CA-4** Dado um recado no desktop, quando a pessoa puxa a alça "Redimensionar recado" e solta, então largura e altura mudam livremente entre 10x8 e 28x24rem, sem passar da borda direita do mural, o recado não sai do lugar, a edição não abre, um `PATCH` leva `width` e `height`, e o tamanho sobrevive à recarga
- **CA-5** Dado o foco na alça, quando a pessoa aperta as setas, então cada uma muda o tamanho em 1rem (com Shift, 4rem) dentro dos limites, o `aria-live` diz "Recado com L por A" e o tamanho é salvo
- **CA-6** Dado o ⋯ aberto, quando a pessoa escolhe "Mover para frente", então o recado fica acima de todos, um `PATCH { front: true }` sai, o foco volta ao ⋯ e o leitor de tela ouve "Recado trazido para a frente"
- **CA-7** Dado o ⋯ aberto, quando a pessoa escolhe um tamanho em "Tamanho" (Pequeno 11x11, Médio 14x14, Grande 20x18, o atual com `aria-pressed="true"`), então o recado muda para ele (recuando para a esquerda se passaria da borda direita), o `PATCH` sai, o foco volta ao ⋯ e o leitor de tela ouve "Recado grande, com 20 por 18"
- **CA-8** Dado o servidor recusando ou fora ao salvar posição, tamanho ou camada, quando a resposta chega, então o recado volta à posição, ao tamanho e à camada de antes e um `role="alert"` diz o que falhou citando o recado (acréscimo)
- **CA-9** Dado cada uma das cinco cores, quando a alça aparece, então as riscas passam 3:1 contra o papel, nos dois temas
- **CA-10** Dado um recado sendo arrastado ou redimensionado, quando a pessoa o vê, então ele perde a rotação, ganha a sombra maior e o cursor segue `prototipo/int-arrastar.png` e `int-redimensionar.png`; com `prefers-reduced-motion` não há transição (visual)

## Decisões do desenvolvedor

- Ver 01 (redimensionar pelo canto só no desktop, limites e tamanhos do ⋯).

## Decisões tomadas sem consulta

- Arrasto e alça só com mouse ou caneta e tela a partir de 768 px (`(hover: hover) and (pointer: fine)`); toque nunca inicia arrasto (no toque vale a grade da 05).
- Esc cancela o arrasto e o redimensionar, como no arrasto do Kanban (o protótipo não tinha): tirar o recado do lugar sem querer não pode ser definitivo.
- O que sobe a camada: arrastar, redimensionar (mouse, setas ou "Tamanho") e "Mover para frente"; mudar texto ou cor não (ver 01: a API sobe o `z` sozinha quando a geometria muda).
- Setas na alça: um `PATCH` por tecla, serializado pela fila do mural; a resposta só confirma.
- Ao soltar, `x` e `y` vão com uma casa decimal de rem (sem salto visível); o tamanho pela alça vai em passos de 0,5rem, como no protótipo.
- `useMediaQuery` em `lib/` (o `useIsMobile` do `app-shell.tsx` fica onde está; trocá-lo está fora do card).
- O mural não rola sozinho perto da borda da janela durante o arrasto (o card não pede; arrastar para baixo já faz o mural crescer).
- Estilos do arrasto e da alça em `mural-gestos.css` e a ponte com o fluxo em `quadro/use-note-gestures.ts` (o `mural.css` e o `use-mural-flow.ts` passariam do limite de 250 linhas).
- A largura do mural para os limites dos gestos é medida na hora (`getBoundingClientRect` do mural, em `lib/medidas.ts`), não pelo `ResizeObserver`: a medida vale no instante do gesto e os testes de componente a simulam.
- "Mover para frente" e "Tamanho" aparecem no ⋯ em qualquer tela nesta entrega (a grade da 05 troca os dois pelos itens de ordem); a alça e o arrasto dependem do `useMediaQuery`.
- O teste do CA-7 da 03 (`mural-menu.test.tsx`) e o passo CA-7 da jornada ganharam "Mover para frente", "Pequeno", "Médio" e "Grande" no começo da ordem do Tab; o resto da expectativa ficou igual.
- Puxar a alça também anuncia "Recado com L por A" ao soltar (o protótipo fazia assim); "Mover para frente" manda o `PATCH` mesmo quando o recado já está por cima.
- Durante o gesto o recado cresce 3% (`scale(1.03)`), como no protótipo.

