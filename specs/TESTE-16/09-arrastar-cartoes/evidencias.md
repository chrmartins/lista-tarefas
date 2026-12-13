# Evidências

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-1: soltar entre dois cartões de outra raia põe o cartão ali na hora, envia a posição e a ordem é a mesma ao recarregar" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "arrasta cartões com o mouse: entre dois cartões de Fazendo, reordena, mostra o espaço de queda e devolve ao soltar fora" | provado |
| CA-2 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-2: soltar mais abaixo ou mais acima na mesma raia reordena na hora e a ordem é a mesma ao recarregar" | provado |
| CA-2 | unitário | apps/web/src/domains/kanban/arrastar/drop-position.test.ts › "CA-2: o início, o meio e o fim da raia dão o índice certo" | provado |
| CA-2 | unitário | apps/web/src/domains/kanban/arrastar/drop-position.test.ts › "CA-2: o ponteiro acima de tudo dá 0, e a raia vazia sempre 0" | provado |
| CA-2 | unitário | apps/web/src/domains/kanban/arrastar/drop-position.test.ts › "CA-2: abaixo do último cartão de uma raia baixa, dentro da altura do quadro, ainda é a raia; abaixo do quadro não" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-3: durante o arrasto o original vira espaço tracejado, o destino mostra o espaço no ponto de queda, a raia fica destacada e a ficha acompanha o ponteiro" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-3: sem movimento reduzido a ficha cria a animação de levantar; com movimento reduzido nenhuma animação é criada" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-4: %s devolve o cartão, não envia nada e não mostra erro" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-5: mover menos de 6 px e soltar é um clique e abre o diálogo; depois de um arrasto de verdade o clique residual não abre" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-5: apertar o ⋯ ou um item do menu aberto não inicia arrasto" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-5: com o diálogo do cartão aberto nenhum cartão inicia arrasto" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/arrasto-toque.test.tsx › "CA-6: o dedo que anda mais de 6 px antes dos 300 ms é rolagem: nada começa, o touchmove fica livre e nenhum cartão é movido" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/arrasto-toque.test.tsx › "CA-6: andar até 6 px segurando não cancela o arrasto, e um toque curto abre o cartão" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/arrasto-toque.test.tsx › "CA-7: segurar 300 ms e arrastar até outra raia move o cartão; o dedo não rola o quadro, só a borda" | provado |
| CA-7 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-7: segurar e arrastar mostra o sinal de "pego", o dedo não rola o quadro, só a borda; soltar move o cartão" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-8: soltar com %s devolve o cartão ao lugar de antes e mostra o alerta; só o 404 recarrega o quadro" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/arrasto-mouse.test.tsx › "CA-9: dois arrastos rápidos do mesmo cartão saem em ordem, com as respostas em qualquer ordem, e a tela termina no último" | provado |
| CA-10 | componente | apps/web/src/domains/kanban/tests/arrasto-toque.test.tsx › "CA-10: com o ponteiro a menos de 48 px da borda o quadro rola a cada quadro até o ponteiro sair; longe das bordas não rola" | provado |
| CA-10 | componente | apps/web/src/domains/kanban/tests/arrasto-toque.test.tsx › "CA-10: perto do topo e da base da janela a página rola na vertical" | provado |
| CA-11 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-11: nenhum arquivo do Kanban importa de domains/todos e lib/drag.ts não importa de domains/" | provado |
| CA-11 | componente | apps/web/src/domains/todos/tests/agenda-remanejar.test.tsx › "cancela o arrasto ao apertar Esc ou soltar fora de um dia válido, devolvendo a tarefa sem chamar a API" | provado |
| CA-11 | unitário | apps/web/src/app/css.test.ts › "CA-3: não guarda seletor removido e mantém todo o CSS do arrasto citado no código" | provado |
| CA-12 | visual | localhost: /kanban › arrastar um cartão com o mouse (ficha, espaços tracejados, raia destacada) | conferir |
| CA-13 | componente | apps/web/src/domains/todos/tests/agenda-remanejar-toque.test.tsx › "CA-13: na agenda o toque segurado por 300 ms e movido não inicia arrasto (sem ficha, sem PATCH)" | provado |
| CA-14 | componente | apps/web/src/domains/kanban/tests/arrasto-toque.test.tsx › "CA-14: ao começar o arrasto no toque o cartão ganha data-dragging, o aviso diz que foi pego e o estilo muda; só sem movimento reduzido há a animação de levantar" | provado |
| CA-14 | componente | apps/web/src/domains/kanban/tests/arrasto-toque.test.tsx › "CA-14: com movimento reduzido o sinal de "pego" é só o estilo estático, sem animação" | provado |

Notas:
- Mutações que refiz (restaurei e conferi por diff): sem cancelar ao andar mais de 6 px (cai o CA-6), sem `preventDefault` ativo no `touchmove` (cai o CA-7), `touchmove` sempre com `preventDefault` (cai o CA-7: prova o "livre antes de ativar"), tempo de segurar 0 (cai CA-6, 7 e 10), sem `opacity` do "pego" (cai os dois CA-14). O seletor `dialog` do bloqueio não derruba nada, mas o CA-5 do diálogo está provado pelo `locked`.
- CA-6 no e2e passa mesmo sem o cancelamento do hook (o navegador cancela o ponteiro ao assumir a rolagem); o CA-6 está provado pelo teste de componente, o e2e só prova a rolagem real. "Reordenar" e "soltar fora" da jornada: CA-2 e CA-4 têm prova própria em componente.
- Ninguém conferiu: o toque foi só simulado por CDP, nunca em aparelho real (segurar sem abrir o menu do sistema, rolagem inercial do iOS). CA-12 fica com o desenvolvedor.
- Agenda: `use-todo-drag.ts` só trocou definições por imports (corpos e valores 14, -18, 8 e 6 idênticos) e `agenda-remanejar.test.tsx`, `css.test.ts` (parte do arrasto) e `todos.css` (arrasto) não mudaram. A rodada 2 leu o registro da tarefa 5.1 (ficha idêntica nos 5 pontos, controle com VIEWPORT_MARGIN_PX acusou; alvos de queda com mesmo tamanho e posição deslocada pelo menu lateral da spec 02) e o aceitou sem refazer a medição. Não medidos: celular (375 px), estilo computado e CSS gerado (`todos.css` não mudou nesta spec).

Veredito: APROVADO
