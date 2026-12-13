# Evidências

Rodada de revisão: 3

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-1: "Mover para Feito" põe o cartão no fim de Feito na hora, muda as contagens e envia laneId e position" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "move cartões só pelo teclado: para Fazendo, Subir e Descer, com recarga conferindo a ordem; Esc fecha o menu e o foco volta ao ⋯" | provado |
| CA-2 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-2: "Subir" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-3: o menu não lista a raia atual em "Mover para"" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-3: com uma raia só, o menu não oferece "Mover para"" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-4: depois de mover para outra raia o foco está no ⋯ do cartão movido e o status diz o destino" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-4: depois de "Subir" o foco fica no ⋯ do cartão, o menu fecha e o status diz "para cima"" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-5: mover com %s devolve o cartão e mostra o alerta" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-6: dois "Descer" seguidos saem em ordem, um depois do outro, e a tela termina na posição do último" | provado |
| CA-6 | unitário | apps/web/src/domains/kanban/dados/write-queue.test.ts › "CA-6: cada escrita só começa depois que a anterior terminou, na ordem em que entrou" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-7: o primeiro movimento falha e o segundo é de outro cartão: só o primeiro volta" | provado |
| CA-7 | unitário | apps/web/src/domains/kanban/dados/write-queue.test.ts › "CA-7: a escrita que falha rejeita só a dela; a seguinte roda e passa" | provado |
| CA-8 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "move cartões só pelo teclado: para Fazendo, Subir e Descer, com recarga conferindo a ordem; Esc fecha o menu e o foco volta ao ⋯" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/mover-cartao-menu.test.tsx › "CA-9: o primeiro movimento do cartão falha (500) e o segundo passa: a tela termina igual ao servidor" | provado |
| CA-10 | e2e | apps/e2e/tests/layout-kanban-menus.spec.ts › "CA-10: o menu do último cartão da última raia aparece inteiro (${largura} px)" | provado |
| CA-10 | e2e | apps/e2e/tests/layout-kanban-menus.spec.ts › "CA-10: o menu da raia aparece inteiro (${largura} px)" | provado |
| CA-11 | e2e | apps/e2e/tests/layout-kanban-itens-desabilitados.spec.ts › "CA-11: no menu do cartão, Subir (primeiro) e Descer (último) parecem desabilitados" | provado |
| CA-11 | e2e | apps/e2e/tests/layout-kanban-itens-desabilitados.spec.ts › "CA-11: no menu da raia, Mover para a esquerda e para a direita nas pontas parecem desabilitados" | provado |
| CA-11 | e2e | apps/e2e/tests/layout-kanban-itens-desabilitados.spec.ts › "CA-11: na única raia, Apagar raia parece desabilitado" | provado |

Notas (rodada 3): CA-11 provado por 3 e2e que medem cor diferente do ativo, `cursor: not-allowed` e contraste >= 3:1 sobre o fundo efetivo do painel (sobe os pais até um fundo opaco), nos menus do cartão e da raia. Mutação feita: sem `.kanban-menu-item:disabled` no `kanban.css` os 3 falharam; restaurado (cmp igual) e build refeito, 3 passam. Não vistos: "Apagar raia" na última de várias raias (testado só na única). Medir estilo computado em e2e foge da regra geral da skill, mas aqui é o que o CA pede (par de cores e cursor, sem cor exata).

Notas (rodada 2): o CA-5 agora também exige a busca de novo do quadro em 400, 404 e rede; o CA-9 confere a tela contra o `board` do servidor falso. O CA-10 mede o item dentro da janela, sem cobertura (`elementFromPoint`) e sem rolagem interna do quadro, a 1280 e 375 px. As duas notas antigas (painel cortado e risco do 1º movimento falhar) foram resolvidas por esses dois critérios. Mutação não refeita.

Notas:
- Não vistos falhar: "Descer" habilitado no meio e o texto "para baixo". Ambos têm prova mesmo assim: o clique em "Descer" só move se ele estiver habilitado (CA-2 e CA-6 conferem ordem e `position` enviada) e o CA-6 espera o texto exato.
- Na jornada, os itens do menu recebem `.focus()` em vez de Tab/setas: o Tab até o ⋯, Enter e Esc são reais.
- Ninguém conferiu: o painel do último cartão da última raia pode ser cortado pelo `overflow-x: auto` do `.kanban-board` (rola, mas fica estranho). Conferir no localhost.
- Risco fora dos critérios: se o 1º movimento do mesmo cartão falha (não 404) e o 2º passa, a reversão põe o cartão no lugar antigo e a tela difere do servidor até recarregar.
- A mudança do seletor do título em `quadro-estados.test.tsx` e o `children` em função do `MenuButton` estão só nas notas do `tarefas.md`, não em "Decisões tomadas sem consulta". O menu da agenda não mudou (nenhum teste de `domains/todos` alterado).

Veredito: APROVADO
