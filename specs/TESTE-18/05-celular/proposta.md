# Mural: grade de 2 colunas e ordem no celular

Card: TESTE-18
Base: 752ce32a81af80a6fc51197913222301ad7a707e
Aprovação visual: não

## Contexto

No celular não cabe o mural livre nem há mouse para arrastar com precisão. O protótipo aprovado (`cap-celular.png`, `int-celular-menu.png`) põe os recados numa grade de 2 colunas, quadrados, e a ordem muda pelo ⋯. Esta entrega fecha o card com esse modo, a dica e o cabeçalho do toque e as medidas de toque.

## O que muda

- Modo grade quando `(max-width: 767px), (pointer: coarse)` (mesma consulta no CSS e no `useMediaQuery`): painel em `grid` de 2 colunas com 0,75rem de folga, recados quadrados (`aspect-ratio: 1`) do tamanho da coluna, sem rotação, sem alça, sem arrasto livre, na ordem de `position`; o tamanho e a posição salvos são ignorados na tela e não mudam.
- Cabeçalho: "+ Novo recado" desce para baixo do título, com alvo de 44 px; a dica vira "Toque num recado para editar; a ordem muda pelo ⋯."
- Menu ⋯ na grade: "Mover para o início", "Subir" e "Descer" (desabilitados nas pontas, nunca escondidos) no lugar de "Mover para frente" e "Tamanho"; depois "Mudar cor" e "Excluir". Mover chama `POST /api/notes/:id/move`, o foco fica no ⋯ e um `role="status"` só para leitor de tela diz "Recado movido para o início", "para cima" ou "para baixo".
- "+ Novo recado" na grade: o rascunho entra no início da grade e o `POST` vai com `position: 0`.
- Toque: ⋯ com 44x44 px, faixa de cola de 2,5rem, cores da barra e do menu com 44 px, botões da barra e itens do menu com 44 px de altura; a barra de edição quebra a linha e cabe na janela.
- `DESIGN.md`: regras do Mural no celular (com o porquê).

## Fora do escopo

- Arrastar para reordenar no toque e redimensionar no celular (o protótipo aprovado não tem).

## Critérios de aceite

- **CA-1** Dado a janela de 375 px, quando o Mural abre, então os recados ficam em 2 colunas, na ordem de `position`, cada um quadrado e da largura da coluna, sem rotação e sem a alça, mesmo os salvos com outro tamanho, e nenhum pedido muda o tamanho ou a posição salvos
- **CA-2** Dado o modo grade (celular ou tela de toque), quando a pessoa arrasta um recado com o dedo ou o mouse, então ele não sai do lugar na grade, nenhum `PATCH` sai e a página rola normalmente
- **CA-3** Dado a janela de 375 px, quando o Mural abre, então "+ Novo recado" fica abaixo do título, com ao menos 44 px de altura, e a dica diz "Toque num recado para editar; a ordem muda pelo ⋯."
- **CA-4** Dado o modo grade, quando a pessoa abre o ⋯, então o painel mostra "Mover para o início", "Subir", "Descer", "Mudar cor" e "Excluir", sem "Mover para frente" nem "Tamanho"; no primeiro recado "Mover para o início" e "Subir" ficam desabilitados e no último "Descer" fica desabilitado, todos à vista
- **CA-5** Dado o modo grade, quando a pessoa escolhe "Mover para o início", "Subir" ou "Descer", então o recado muda de lugar na grade na hora, o `move` sai com a posição nova, o foco fica no ⋯ dele, o leitor de tela ouve para onde foi e a ordem sobrevive à recarga
- **CA-6** Dado o modo grade, quando a pessoa toca em "+ Novo recado", então o rascunho aparece no início da grade, em edição, e o `POST` leva `position: 0`
- **CA-7** Dado o ⋯ do último recado da grade aberto a 375 px, quando o painel aparece, então o último item fica inteiro na janela e o elemento no centro dele é o próprio item; a barra de edição de um recado na coluna da direita também cabe inteira na janela (acréscimo)
- **CA-8** Dado o servidor recusando ou fora ao mover na grade, quando a resposta chega, então a ordem volta à de antes e um `role="alert"` diz o que falhou citando o recado (acréscimo)
- **CA-9** Dado a janela de 375 px, quando a pessoa mede os controles, então o ⋯, as cores, os botões da barra e os itens do menu têm ao menos 44 px, e a página não rola de lado (acréscimo)
- **CA-10** Dado a grade nos dois temas, quando a pessoa a vê, então ela segue `prototipo/cap-celular.png` e `int-celular-menu.png` (visual)

## Decisões do desenvolvedor

- Ver 01 (grade de 2 colunas no celular, ordem pelo ⋯).

## Decisões tomadas sem consulta

- "Ou toque" do card: tela de toque a partir de 768 px (tablet) também usa a grade — aprovado pelo dono (pergunta 2); o protótipo só olhava a largura, e ali o tablet ficaria com recados soltos que não podem ser arrastados.
- Rascunho criado na grade vai ao servidor com `x` e `y` do primeiro espaço livre de um mural de 60rem (largura comum no desktop), para aparecer num lugar livre quando a pessoa abrir no computador.
- Mover na grade não sobe a camada (não é "mexer" no mural livre).
- Na grade a ordem do HTML é a ordem visual (a grade não reordena com CSS), então o Tab segue a ordem dos recados.
- A dica do cabeçalho tem as duas frases e o `mural-celular.css` mostra a do toque, com a mesma consulta da grade: sem esperar o JavaScript, a frase certa aparece já na primeira pintura.
- Foco no ⋯ depois de mover: o ⋯ já fecha com o foco nele e o React devolve o foco ao elemento que muda de lugar no HTML; não há código a mais para isso (o teste de componente quebra se o ⋯ não recebe o foco ao fechar; a jornada confere com "Descer", que move o próprio nó).
- O índice de "Subir"/"Descer" e o `position` do `move` contam só os recados salvos (o rascunho em envio não existe no servidor).
- Falha num movimento só devolve a ordem se ele foi o último feito; com outro depois na fila, a lista é buscada de novo quando a fila esvazia (como no Kanban).
- Acrescentado ao CA-2 um e2e do tablet de toque a 900 px (grade, sem alça), para provar a parte `(pointer: coarse)` da consulta.
