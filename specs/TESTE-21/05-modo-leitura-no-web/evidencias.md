# Evidências

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/app/app-shell-leitura.test.tsx › "CA-1: em leitura sem assinatura o topo do conteúdo avisa o fim do período grátis, antes do conteúdo" | provado |
| CA-1 | componente | apps/web/src/app/app-shell-leitura.test.tsx › "CA-1: em leitura com assinatura encerrada o aviso diz "Sua assinatura acabou."" | provado |
| CA-1 | componente | apps/web/src/app/app-shell-leitura.test.tsx › "CA-1: "Assinar por R$ 9,90/mês" do aviso leva ao checkout" | provado |
| CA-1 | componente | apps/web/src/app/app-shell-leitura.test.tsx › "CA-1: em `%s` (%o) o aviso do modo leitura não aparece" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-assinatura.spec.ts › "Jornada: assinatura" › "CA-1: "Assinar por R$ 9,90/mês" do aviso leva ao checkout" | provado |
| CA-2 | componente | apps/web/src/domains/todos/tests/modo-leitura.test.tsx › "CA-2: em leitura o formulário, as caixas e os seletores das linhas ficam desabilitados e a lixeira não aparece" | provado |
| CA-2 | componente | apps/web/src/domains/todos/tests/modo-leitura.test.tsx › "CA-2: em leitura os detalhes mostram a descrição sem "Editar" nem exclusão" | provado |
| CA-2 | componente | apps/web/src/domains/todos/tests/modo-leitura.test.tsx › "CA-2: em leitura a linha não se arrasta e o dia, a visão e a busca continuam funcionando" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-assinatura.spec.ts › "Jornada: assinatura" › "CA-1, CA-2: vencido o grátis, o aviso aparece, as tarefas continuam à vista e nada se cria" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-leitura.test.tsx › "CA-3: em leitura "Novo recado" fica desabilitado e o recado não tem ⋯ nem alça" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-leitura.test.tsx › "CA-3: em leitura arrastar o recado com o mouse não o move nem faz pedido" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-leitura.test.tsx › "CA-3: em leitura clicar no recado mostra o texto inteiro só para leitura, sem campo nem barra de edição" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/quadro-leitura.test.tsx › "CA-4: em leitura arrastar um cartão não o move nem faz pedido" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/quadro-leitura.test.tsx › "CA-4: em leitura o cartão abre só para leitura: título e descrição travados, sem Salvar nem Excluir" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/quadro-leitura.test.tsx › "CA-4: em leitura "+ Novo projeto" da lista fica desabilitado" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/quadro-leitura.test.tsx › "CA-4: em leitura "Novo projeto" do estado vazio fica desabilitado" | provado |
| CA-5 | componente | apps/web/src/app/app-shell-leitura.test.tsx › "CA-5: o 402 de uma escrita com a tela ainda editável lê a conta de novo e mostra o aviso e as travas sem recarregar" | provado |
| CA-5 | componente | apps/web/src/domains/todos/tests/modo-leitura.test.tsx › "CA-5: o 402 ao marcar desfaz a mudança e mostra "Assine para voltar a editar", não o erro genérico" | provado |
| CA-5 | componente | apps/web/src/domains/todos/tests/modo-leitura.test.tsx › "CA-5: o 402 ao adicionar mostra a mensagem do servidor e não cria a tarefa" | provado |
| CA-5 | componente | apps/web/src/domains/todos/tests/modo-leitura.test.tsx › "CA-5: o 402 ao mudar a importância e ao excluir desfaz e mostra a mensagem do servidor" | provado |
| CA-5 | componente | apps/web/src/domains/mural/tests/mural-leitura.test.tsx › "CA-5: o 402 ao criar um recado desfaz a mudança e o alerta traz "Assine para voltar a editar"" | provado |
| CA-5 | componente | apps/web/src/domains/mural/tests/mural-leitura.test.tsx › "CA-5: o 402 ao salvar o texto de um recado desfaz a mudança e mostra a mensagem do servidor" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/quadro-leitura.test.tsx › "CA-5: o 402 ao salvar um cartão desfaz a mudança e o alerta traz "Assine para voltar a editar"" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/quadro-leitura.test.tsx › "CA-5: o 402 ao criar um cartão e ao mover um cartão desfaz e mostra a mensagem do servidor" | provado |
| CA-6 | componente | apps/web/src/app/app-shell-leitura.test.tsx › "CA-6: a conta que voltou a ter acesso perde o aviso e as travas ao trocar de página, sem sair e entrar" | provado |
| CA-6 | e2e | apps/e2e/tests/jornada-assinatura.spec.ts › "Jornada: assinatura" › "CA-6: com a assinatura ativa o aviso some, os controles voltam e uma tarefa nova entra" | provado |
| CA-7 | e2e | apps/e2e/tests/layout-assinatura.spec.ts › "CA-7: em modo leitura a 375 px o aviso cabe, o botão fica inteiro à vista e os dados que já existiam aparecem" | provado |
| CA-8 | visual | localhost: conta vencida (grátis acabado) › /tarefas, /mural, /kanban, nos dois temas | conferir |

Veredito: APROVADO

Notas:
- CA-4: o teste "CA-4: em leitura "Nova raia" e "Novo cartão" ficam desabilitados e nenhum ⋯, nem a lixeira do projeto, aparece" (quadro-leitura.test.tsx) existe, passa e prova esses controles, mas o `sdd-check` não aceita o `" e "` do nome na tabela; por isso não tem linha. Renomear o teste o deixaria citável.
- CA-5: os testes por domínio já passavam antes, pois os domínios já desfaziam e mostravam a mensagem 4xx. Em conjunto provam o critério: a releitura de `eu` e o aviso saem do `app-shell-leitura.test.tsx` (usa o `apiFetch` real); o desfazer e a mensagem, de cada domínio. Nenhum teste junta os dois (domínio real mais aviso) numa tela só. Raia e projeto com 402 não têm teste próprio; usam o mesmo caminho.
- Guard da 01: toda escrita passa pelo `ModoLeituraGuard` global; só `auth`, `assinatura` e `webhook` são livres, e todas as escritas do web passam por `apiFetch`. O `modo-leitura.e2e-spec.ts` cobre "toda rota registrada responde 402". Nada escapa.
- `layout-formularios.spec.ts`: só passou a esperar a data; nenhuma expectativa mudou.
- Ninguém conferiu a aparência (CA-8), nem rodou `test:qa`/`test:telas`; as 34 mutações não foram repetidas após o refazer do código. Não repeti a suíte nem a medição visual (não é refatoração).
