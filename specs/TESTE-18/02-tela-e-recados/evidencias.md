# Evidências: Mural, rota, moldura e recados na tela

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/app/app-shell.test.tsx › "CA-1: o menu lateral tem Tarefas, Kanban e Mural, nessa ordem, e Mural leva a /mural" | provado |
| CA-1 | componente | apps/web/src/app/app-shell.test.tsx › "CA-4: em %s só o link \"%s\" tem aria-current=\"page\"" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "abre as Tarefas e vai ao Mural pelo menu lateral, sem recarregar" | provado |
| CA-2 | componente | apps/web/src/domains/mural/tests/mural-estados.test.tsx › "CA-2: com o GET pendente mostra \"Carregando o mural…\" e nenhum recado" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-estados.test.tsx › "CA-3: erro (%s) mostra o alerta e \"Tentar de novo\" busca de novo e troca o alerta pelos recados" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-estados.test.tsx › "CA-4: sem recados o painel mostra \"Nenhum recado ainda\" e o caminho para colar o primeiro" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-estados.test.tsx › "CA-4: com recados o vazio não aparece" | provado |
| CA-5 | componente | apps/web/src/domains/mural/tests/mural-recados.test.tsx › "CA-5: cada recado é um article com o texto como nome, na posição, no tamanho, na cor e na camada salvos, inclinado de −2° a 2°" | provado |
| CA-5 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-5: a rotação fica entre −2° e 2° e é sempre a mesma para o mesmo id" | provado |
| CA-5 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-5: o estilo leva posição e tamanho em rem, a rotação e a camada" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "vê os três recados lado a lado, na ordem de x, cada um com a cor salva" | provado |
| CA-6 | e2e | apps/e2e/tests/layout-mural.spec.ts › "CA-6: o recado salvo além da borda direita aparece inteiro, encostado nela, sem pedido à API; o salvo abaixo do fim faz o painel crescer" | provado |
| CA-6 | componente | apps/web/src/domains/mural/tests/mural-recados.test.tsx › "CA-6: num mural de 60rem o recado salvo em x 90 é desenhado encostado na borda direita, sem nenhum pedido à API além do GET" | provado |
| CA-6 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-6: no mural estreito o x exibido encosta na borda direita; quando cabe, fica o salvo" | provado |
| CA-6 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-6: o mural tem no mínimo 40rem e cresce até o recado mais baixo mais 6rem" | provado |
| CA-7 | e2e | apps/e2e/tests/layout-mural.spec.ts › "CA-7: o recado de 280 caracteres em 11x11rem mantém o tamanho, corta o texto na borda e não rola nem alarga o mural" | provado |
| CA-8 | e2e | apps/e2e/tests/acessibilidade-mural.spec.ts › "CA-8: no tema ${tema === 'dark' ? 'escuro' : 'claro'}, título, dica e vazio passam 4,5:1 e o texto passa 4,5:1 sobre as cinco cores" | provado |
| CA-9 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-9: cada arquivo do mural tem até 250 linhas e há arquivos para medir" | provado |
| CA-9 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-9: mural.css começa com o @reference e não tem cor em hex; as cores do papel são tokens do globals.css" | provado |
| CA-10 | visual | localhost: /mural com recados nas cinco cores, tema escuro e tema claro (comparar com specs/TESTE-18/prototipo/cap-escuro-b.png e cap-claro-b.png) | conferir |

Notas:
- CA-10 não foi conferido por ninguém: o dono ainda não aprovou o visual (Aprovação visual: não); nenhuma imagem foi gerada.
- Implementador não viu falhar: os passos da jornada que repetem testes de componente, a asserção "há arquivos para medir" do CA-9 e a pré-condição "mural mais estreito que x 90 + 14" do CA-6; são guardas, as asserções principais de cada critério foram vistas falhar.
- O revisor não rodou testes: a avaliação é por leitura do código e dos testes, com o resultado da suíte informado (web 407, e2e 72 verdes, jornada com --repeat-each=2).

Veredito: APROVADO
