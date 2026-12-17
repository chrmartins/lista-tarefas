# Evidências

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/kanban/tests/projetos-criar.test.tsx › "CA-1: \"+ Novo projeto\" vira o campo com foco e limite de 50; Esc fecha sem criar e o foco volta ao botão" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1, CA-2, CA-3, CA-5, CA-6, CA-8, CA-9: cria, renomeia e exclui projetos pela barra lateral" | provado |
| CA-2 | componente | apps/web/src/domains/kanban/tests/projetos-criar.test.tsx › "CA-2: nome vazio (%j) mostra \"Dê um nome ao projeto\" e não envia" | provado |
| CA-2 | componente | apps/web/src/domains/kanban/tests/projetos-criar.test.tsx › "CA-2: nome repetido (outra caixa, espaços nas pontas) mostra a recusa do servidor e não cria" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/projetos-criar.test.tsx › "CA-3: Enter cria com o nome aparado, navega ao projeto novo, fecha o campo, seleciona o item e leva o foco ao título" | provado |
| CA-3 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-3, CA-5: cria pela gaveta, que fecha e abre o quadro novo, com o ⋯ à vista e de 44 px" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/projetos-criar.test.tsx › "CA-4: Enter de novo durante o envio cria um projeto só" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/projetos-criar.test.tsx › "CA-4: falha do servidor (%s) mantém o campo com o texto e avisa que não foi possível criar" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/projetos-editar.test.tsx › "CA-5: o ⋯ \"Ações do projeto\" está à vista, o menu tem \"Renomear\" e \"Excluir projeto\" nessa ordem e Esc devolve o foco ao ⋯" | provado |
| CA-5 | e2e | apps/e2e/tests/layout-kanban-menus.spec.ts › "CA-5: o menu do projeto aparece inteiro (${largura} px)" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/projetos-editar.test.tsx › "CA-6: %s renomeia: PATCH com o nome aparado, título e lista com o nome novo, campo fechado e foco no ⋯" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/projetos-editar.test.tsx › "CA-7: %s fecha sem enviar nem mudar nada e devolve o foco ao ⋯" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/projetos-editar.test.tsx › "CA-7: nome vazio mostra \"Dê um nome ao projeto\" e não envia; o campo continua aberto" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/projetos-editar.test.tsx › "CA-7: nome repetido (outra caixa) mostra a recusa do servidor, mantém o campo e o nome antigo" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/projetos-excluir.test.tsx › "CA-8: a confirmação é um alertdialog abaixo do título, com as contagens, foco em \"Cancelar\" e Esc fecha sem excluir" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/projetos-excluir.test.tsx › "CA-8: singular com 1 raia e 1 cartão; \"Cancelar\" fecha sem excluir" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/projetos-excluir.test.tsx › "CA-9: confirmar manda o DELETE, tira o projeto da lista na hora, abre o anterior e leva o foco ao título dele" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/projetos-excluir.test.tsx › "CA-9: sendo o primeiro, abre o seguinte" | provado |
| CA-9 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1, CA-2, CA-3, CA-5, CA-6, CA-8, CA-9: cria, renomeia e exclui projetos pela barra lateral" | provado |
| CA-10 | componente | apps/web/src/domains/kanban/tests/projetos-excluir.test.tsx › "CA-10: excluir o único projeto mostra o estado vazio e a barra do quadro não aparece" | provado |
| CA-10 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-10, CA-12: excluir o último projeto leva ao estado vazio e \"Novo projeto\" cria de novo" | provado |
| CA-11 | componente | apps/web/src/domains/kanban/tests/projetos-excluir.test.tsx › "CA-11: o servidor recusa a exclusão: o projeto volta ao mesmo lugar, a página fica nele e o alerta mostra o motivo" | provado |
| CA-11 | componente | apps/web/src/domains/kanban/tests/projetos-excluir.test.tsx › "CA-11: falha de rede mostra o aviso genérico e o projeto continua na lista" | provado |
| CA-12 | componente | apps/web/src/domains/kanban/tests/projetos-criar.test.tsx › "CA-12: \"Novo projeto\" do estado vazio abre o campo da barra lateral com o foco nele" | provado |
| CA-12 | componente | apps/web/src/domains/kanban/tests/projetos-criar.test.tsx › "CA-12: o pedido do estado vazio avisa a barra para abrir a gaveta antes de abrir o campo" | provado |
| CA-12 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-12: no estado vazio, \"Novo projeto\" abre a gaveta com o campo focado" | provado |

Notas:
- CA-10 e CA-12 na jornada simulam só o servidor de projetos (`page.route`), o que está fora do código sob teste; a tela, o foco e a navegação são reais. Aceitável, e o componente prova os mesmos critérios sem depender disso.
- O apagamento de raias e cartões no servidor (parte do CA-9) é provado na spec 01 (`projetos.e2e-spec.ts`); aqui a jornada confere, com servidor real, que o id excluído vira "Projeto não encontrado".
- Sem espera fixa nos testes novos. Não vi os testes falharem sem a mudança (leitura: todos dependem de controles novos); não refiz medição de aparência (não há CSS comparado nesta spec).

Veredito: APROVADO
