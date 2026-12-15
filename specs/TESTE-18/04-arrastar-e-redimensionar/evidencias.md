# Evidências: Mural, arrastar, redimensionar e camada no desktop

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/mural/tests/mural-arrastar.test.tsx › "CA-1: arrastar com o mouse por mais de 6 px leva o recado junto, por cima dos outros, e ao soltar o PATCH leva x e y em rem" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-1: arrasta o primeiro recado com o mouse para cima do segundo; recarrega e ele continua lá, por cima" | provado |
| CA-2 | componente | apps/web/src/domains/mural/tests/mural-arrastar.test.tsx › "CA-2: até 6 px entre apertar e soltar nada se move e a edição abre, sem pedido" | provado |
| CA-2 | componente | apps/web/src/domains/mural/tests/mural-arrastar.test.tsx › "CA-2: depois de um arrasto de verdade, o clique residual não abre a edição" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-arrastar.test.tsx › "CA-3: o recado para nas bordas esquerda, de cima e direita, e levado abaixo do fim o mural cresce até ele" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-arrastar.test.tsx › "CA-3: Esc durante o arrasto devolve o recado ao lugar de antes, sem pedido, e o clique que vem depois não abre a edição" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-arrastar.test.tsx › "CA-3: o toque não inicia arrasto" | provado |
| CA-3 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-3: o arrasto prende o recado nas bordas esquerda, de cima e direita, e é livre para baixo" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-redimensionar.test.tsx › "CA-4: puxar a alça muda largura e altura livres, sem mover o recado nem abrir a edição, e ao soltar o PATCH leva width e height" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-redimensionar.test.tsx › "CA-4: o tamanho fica entre 10x8 e 28x24 e não passa da borda direita do mural" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-redimensionar.test.tsx › "CA-4: no mural largo a largura para em 28" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-redimensionar.test.tsx › "CA-4: Esc no meio devolve o tamanho de antes, sem pedido" | provado |
| CA-4 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-4: o tamanho fica entre 10x8 e 28x24, em passos de 0,5, sem passar da borda direita" | provado |
| CA-4 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-4: puxa a alça do canto; o recado não sai do lugar e, recarregando, o tamanho novo continua" | provado |
| CA-5 | componente | apps/web/src/domains/mural/tests/mural-redimensionar.test.tsx › "CA-5: com o foco na alça, as setas mudam 1rem (Shift, 4rem) dentro dos limites, anunciam o tamanho e salvam a cada tecla" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-5 e CA-7: aumenta pela seta na alça e escolhe \"Pequeno\" em \"Tamanho\" no ⋯; recarrega e fica 11 por 11" | provado |
| CA-6 | componente | apps/web/src/domains/mural/tests/mural-redimensionar.test.tsx › "CA-6: \"Mover para frente\" põe o recado acima de todos, manda PATCH { front: true }, devolve o foco ao ⋯ e anuncia" | provado |
| CA-7 | componente | apps/web/src/domains/mural/tests/mural-redimensionar.test.tsx › "CA-7: \"Tamanho\" marca o atual; escolher \"Grande\" aplica 20x18, manda o PATCH, devolve o foco ao ⋯ e anuncia" | provado |
| CA-7 | componente | apps/web/src/domains/mural/tests/mural-redimensionar.test.tsx › "CA-7: \"Grande\" num recado perto da borda direita recua para a esquerda e o PATCH leva o x" | provado |
| CA-7 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-7: \"Grande\" num recado no canto direito recua o x; quando cabe, o x fica" | provado |
| CA-7 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-5 e CA-7: aumenta pela seta na alça e escolhe \"Pequeno\" em \"Tamanho\" no ⋯; recarrega e fica 11 por 11" | provado |
| CA-8 | componente | apps/web/src/domains/mural/tests/mural-gestos-erros.test.tsx › "CA-8: ${nome} recusado por %s volta posição, tamanho e camada de antes e mostra o alerta citando o recado" | provado |
| CA-9 | e2e | apps/e2e/tests/acessibilidade-mural.spec.ts › "CA-9: no tema ${tema === 'dark' ? 'escuro' : 'claro'}, as riscas da alça \"Redimensionar recado\" passam 3:1 sobre as cinco cores" | provado |
| CA-10 | visual | localhost: /mural › arrastar um recado pelo texto e puxar a alça do canto, nos dois temas e com movimento reduzido; comparar com specs/TESTE-18/prototipo/int-arrastar.png e int-redimensionar.png | conferir |

- CA-8 roda 9 casos (arrastar, alça e "Mover para frente" × 400, 500 e rede); "Tamanho" no ⋯ e as setas usam o mesmo `reshape` da alça, sem teste de falha próprio.
- Os passos novos da jornada (largura, altura e corpo do PATCH depois de recarregar) não foram vistos falhar no navegador; os testes de componente equivalentes foram.
- "Mover para frente" e "Tamanho" aparecem no ⋯ também no celular até a spec 05 (decisão registrada).
- A troca da ordem do Tab no teste do CA-7 da 03 (mural-menu.test.tsx) e no passo CA-7 da jornada está registrada em "Decisões tomadas sem consulta" e só acrescenta os quatro itens novos no começo.

Veredito: APROVADO
