# Evidências: Mural, grade de 2 colunas e ordem no celular

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | e2e | apps/e2e/tests/layout-mural.spec.ts › "CA-1: os recados ficam em 2 colunas, na ordem de position, quadrados e da largura da coluna (também o salvo em 20x18), sem alça e sem pedido" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-1: no celular, vê os recados em 2 colunas, cada um quadrado e da largura da coluna" | provado |
| CA-2 | componente | apps/web/src/domains/mural/tests/mural-celular.test.tsx › "CA-2: na grade, arrastar o recado com o mouse ou com o dedo não o tira do lugar nem faz pedido, e não há alça" | provado |
| CA-2 | e2e | apps/e2e/tests/layout-mural.spec.ts › "CA-2: a tela de toque larga também mostra a grade de 2 colunas, sem alça" | provado |
| CA-3 | e2e | apps/e2e/tests/layout-mural.spec.ts › "CA-3: \"+ Novo recado\" fica abaixo do título, com ao menos 44 px de altura, e a dica é a do toque" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-celular.test.tsx › "CA-4: na grade, o ⋯ tem \"Mover para o início\", \"Subir\", \"Descer\", as cores e \"Excluir\", sem \"Mover para frente\" nem \"Tamanho\"; as pontas ficam desabilitadas, não escondidas" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-celular.test.tsx › "CA-4: na grade, a ordem segue `position`, não a ordem em que a lista chegou" | provado |
| CA-5 | componente | apps/web/src/domains/mural/tests/mural-celular.test.tsx › "CA-5: \"Subir\", \"Descer\" e \"Mover para o início\" mudam a ordem antes da resposta, mandam o move com a posição nova, deixam o foco no ⋯ e anunciam" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-5: sobe um recado pelo ⋯, desce de volta e depois o põe no início; recarrega e ele continua primeiro" | provado |
| CA-6 | componente | apps/web/src/domains/mural/tests/mural-celular.test.tsx › "CA-6: na grade, \"+ Novo recado\" põe o rascunho em edição no início e o POST leva position 0" | provado |
| CA-6 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-6: toca em \"+ Novo recado\", escreve e o recado aparece no início da grade" | provado |
| CA-7 | e2e | apps/e2e/tests/layout-mural.spec.ts › "CA-7: o ⋯ do último recado mostra o último item inteiro na janela; a barra de edição da coluna da direita cabe na janela" | provado |
| CA-8 | componente | apps/web/src/domains/mural/tests/mural-celular.test.tsx › "CA-8: com %s no move, a ordem volta à de antes e o alerta cita o recado" | provado |
| CA-8 | componente | apps/web/src/domains/mural/tests/mural-celular.test.tsx › "CA-8: com 404 no move, o recado sai da tela, o alerta aparece e a lista é buscada de novo" | provado |
| CA-9 | e2e | apps/e2e/tests/layout-mural.spec.ts › "CA-9: o ⋯, as cores, os botões da barra e os itens do menu têm ao menos 44 px, e a página não rola de lado" | provado |
| CA-10 | visual | localhost: /mural a 375 px, temas claro e escuro, com e sem o ⋯ de um recado aberto (comparar com prototipo/cap-celular.png e int-celular-menu.png) | conferir |

- CA-1: a parte "nenhum pedido muda o tamanho ou a posição salvos" (`escritas` vazia) nunca foi vista falhar, porque nada no código faz esse pedido; vale como guarda, não como prova de uma linha.
- CA-2: "a página rola normalmente" não é medida por rolagem de dedo; a leitura confirma que na grade nada chama `preventDefault` nem põe `touch-action: none` (o arrasto ignora toque e está desligado; a alça, única com `touch-action`, não existe).
- CA-7: o último recado (5.º) fica na coluna da esquerda; o painel do ⋯ na coluna da direita não é medido no fim da página (a barra de edição da direita é).
- CA-10: ninguém conferiu ainda a aparência da grade nos dois temas.

Veredito: APROVADO
