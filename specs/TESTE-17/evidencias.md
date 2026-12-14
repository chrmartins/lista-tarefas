# Evidências do TESTE-17

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "a 1280 px o diálogo ocupa a janela menos 24 px, e topo e rodapé seguem à vista depois de rolar a descrição" | provado |
| CA-1 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-1: \"Novo cartão\" abre um diálogo modal com nome, título e descrição em branco e o foco no título" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "a 375 px o diálogo ocupa a janela inteira, com topo e rodapé à vista" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-3: o topo do cartão novo tem título, Fechar e o campo \"Raia\"" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-3: o topo do cartão existente tem título, Fechar e o nome da raia em texto, sem campo" | provado |
| CA-4 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "a 1280 px o diálogo ocupa a janela menos 24 px, e topo e rodapé seguem à vista depois de rolar a descrição" | provado |
| CA-4 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "a 375 px o diálogo ocupa a janela inteira, com topo e rodapé à vista" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "a página atrás não rola com a roda e a rolagem volta ao fechar, na mesma posição" | provado |
| CA-5 | componente | apps/web/src/components/ui/dialog.test.tsx › "CA-5: a variante cheia trava a rolagem da página e, ao desmontar, devolve o valor anterior" | provado |
| CA-6 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-6: a 1920 px a descrição usa a largura toda do diálogo para a escrita" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-1: \"Novo cartão\" abre um diálogo modal com nome, título e descrição em branco e o foco no título" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-7: no cartão existente o foco está na descrição, com o cursor depois do último caractere" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-8: o rodapé do cartão novo tem Salvar e Cancelar, sem Excluir cartão" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-8: o rodapé do existente tem Excluir cartão antes de Salvar e Cancelar, e a confirmação vem antes de apagar" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-9: sem nada digitado, %s fecha sem perguntar e o foco volta ao cartão que abriu" | provado |
| CA-10 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-10: com algo digitado, %s pergunta \"Descartar alterações?\" e \"Continuar editando\" devolve o foco ao último campo" | provado |
| CA-11 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-11: %s+Enter em qualquer campo salva um pedido só, mesmo repetido" | provado |
| CA-11 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-11: Ctrl+Enter com título vazio mostra o erro e não envia" | provado |
| CA-11 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-11: Ctrl+Enter com a confirmação de exclusão aberta não salva" | provado |
| CA-12 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-3: o título aceita até 200 caracteres e a descrição até 50.000" | provado |
| CA-12 | componente | apps/web/src/domains/kanban/tests/cartoes-tela-cheia.test.tsx › "CA-11: Ctrl+Enter com título vazio mostra o erro e não envia" | provado |
| CA-13 | componente | apps/web/src/components/ui/dialog.test.tsx › "CA-13: sem a variante o diálogo mantém a classe de sempre e a página continua rolável" | provado |
| CA-14 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-10: Tab e Shift+Tab nunca saem do diálogo e o quadro atrás fica inerte" | provado |
| CA-15 | visual | localhost: /kanban › abrir um cartão com descrição longa, a 1280 e 375 px, nos temas Claro e Escuro (menu de tema) | aprovado |

- CA-15: o desenvolvedor disse no chat "visual do TESTE-17 aprovado" (inclui os ajustes do grupo 4); registrado como aprovado a pedido do orquestrador, não pelo revisor.
- CA-6 (reescrito): conferido no corpo do passo da jornada: largura do texto > largura do diálogo - 80 px e centralizado; falharia com o limite antigo de 46rem. Medi apenas lendo o código; não rodei a jornada.
- CA-12: o teste novo da tarefa 2.12 só repete o `maxlength` que já existia (não falharia sem a mudança), então não o usei; valem o teste antigo de limites e a mensagem de título vazio do CA-11. Os limites 201 e 50.001 são provados só pelo atributo `maxlength`.
- CA-4 a 375 px: o passo confere topo e rodapé dentro da janela, mas não que a descrição rola nem que preenche a altura (isso só é conferido a 1280 px). CA-14 prova a circulação do foco e o quadro inerte, não a ordem exata (decisão registrada: título, Fechar, raia, descrição, rodapé).
- Grupo 4 (ajustes do desenvolvedor, sem critério): ninguém mediu a aparência contra a base; a spec não tem `## Comparação com a base` (não é refatoração).

Veredito: APROVADO
