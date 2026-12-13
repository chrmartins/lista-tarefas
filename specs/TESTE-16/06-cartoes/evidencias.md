# Evidências

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-1: \"Novo cartão\" abre um diálogo modal com nome, título e descrição em branco e o foco no título" | provado |
| CA-2 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-2: Salvar cria o cartão na hora, no fim da raia certa, fecha o diálogo e devolve o foco ao botão da raia" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "Jornada: kanban" › "recarrega e o cartão continua" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-3: título %s mostra o erro e nada é enviado" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-3: o título aceita até 200 caracteres e a descrição até 50.000" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-3: título e descrição vão aparados e a descrição vazia é enviada como ausente" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-4: sem digitar nada, %s fecha sem criar e o foco volta ao botão \"Novo cartão\"" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-5: cartão novo com texto digitado, %s pergunta antes; \"Continuar editando\" mantém o texto e o foco no campo; \"Descartar\" fecha" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-5: cartão existente alterado, %s pergunta antes; \"Continuar editando\" mantém o texto; \"Descartar\" fecha sem salvar" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-6: clicar no cartão abre o diálogo preenchido com o foco no título; editar e salvar muda o cartão na hora e devolve o foco a ele" | provado |
| CA-6 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "Jornada: kanban" › "abre o cartão, edita e salva: o cartão muda e continua assim depois de recarregar" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-7: \"Excluir\" pede confirmação com o foco em \"Cancelar\"; \"Cancelar\" e Esc fecham só a confirmação; \"Excluir\" apaga o cartão" | provado |
| CA-7 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "Jornada: kanban" › "exclui o cartão com confirmação: Esc só cancela a confirmação e Excluir apaga" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/cartoes-erros.test.tsx › "CA-8: criar com %s desfaz o cartão e mostra o alerta com o título" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/cartoes-erros.test.tsx › "CA-8: editar com %s devolve título e descrição de antes e mostra o alerta" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/cartoes-erros.test.tsx › "CA-8: excluir com %s põe o cartão de volta no lugar e mostra o alerta" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/cartoes-dialogo.test.tsx › "CA-9: clique duplo e Enter duplo em \"Salvar\" enviam uma requisição só e criam um cartão só" | provado |
| CA-10 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-10: Tab e Shift+Tab nunca saem do diálogo e o quadro atrás fica inerte" | provado |
| CA-11 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-11: o título longo sem espaços quebra dentro da raia, sem estourar a largura nem ser cortado" | provado |
| CA-12 | visual | localhost: /kanban › "Novo cartão" (diálogo), clicar num cartão (preenchido), Excluir (confirmação), no desktop e em 375 px | conferir |
| CA-13 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-13: nenhum .tsx do kanban usa classe todo-* e o erro tem estilo próprio só com tokens no kanban.css" | provado |
| CA-13 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-13: o erro do Kanban, aberto direto, tem a mesma cor, borda e fundo do erro da agenda" | provado |
| CA-14 | componente | apps/web/src/domains/kanban/tests/quadro-barra.test.tsx › "CA-14: a barra fica no cabeçalho, junto do título "Kanban", com "Nova raia" e depois "Novo cartão"" | provado |
| CA-14 | componente | apps/web/src/domains/kanban/tests/quadro-barra.test.tsx › "CA-14: nenhuma raia tem "Novo cartão" no pé e o quadro não termina com a coluna "Nova raia"" | provado |
| CA-14 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-14: a barra fica à direita do título, na mesma linha, com "Nova raia" à esquerda de "Novo cartão"" | provado |
| CA-15 | componente | apps/web/src/domains/kanban/tests/quadro-barra.test.tsx › "CA-15: "Novo cartão" abre o diálogo com o campo "Raia": as raias na ordem do quadro, a primeira escolhida" | provado |
| CA-15 | componente | apps/web/src/domains/kanban/tests/quadro-barra.test.tsx › "CA-15: sem mexer no campo, "Salvar" cria no fim da primeira raia" | provado |
| CA-15 | componente | apps/web/src/domains/kanban/tests/quadro-barra.test.tsx › "CA-15: escolher uma raia que não é a primeira cria o cartão no fim dela, e só nela" | provado |
| CA-15 | componente | apps/web/src/domains/kanban/tests/quadro-barra.test.tsx › "CA-15: sem raias o botão fica desabilitado e "Crie uma raia primeiro" está na tela, ligado ao botão" | provado |
| CA-16 | componente | apps/web/src/domains/kanban/tests/quadro-barra.test.tsx › "CA-16: "Nova raia" abre o campo logo abaixo da barra, fora da faixa das raias" | provado |
| CA-16 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-13: Esc fecha o campo e o foco volta ao botão "+ Nova raia"" | provado |
| CA-16 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-8: com 10 raias o botão fica desabilitado e o motivo está no texto da tela" | provado |
| CA-17 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-17: a barra desce para baixo do título, os dois botões ficam lado a lado e medem ao menos 44 px" | provado |
| CA-17 | visual | localhost: /kanban a 375 px, barra abaixo do título com os dois botões lado a lado | conferir |

Notas (rodada 2, barra):
- Li os testes: a barra e a ordem são provadas por DOM no componente e por caixas no e2e (1280 e 375 px); o select "Raia" é provado com o envio ao `/lanes/3/cards` e o foco volta ao botão. Mutação não refeita; confio no "falhou sem a mudança" da tarefa 6.1 e 6.2.
- Não provado em teste: o foco volta ao botão da barra ao fechar o diálogo sem salvar (só ao salvar, CA-15 do "escolher outra raia"); o CA-4 já cobre o cancelar. A aparência da barra (CA-17) fica com o desenvolvedor.

Notas:
- Revisão por leitura do diff e dos testes; a suíte não foi rodada de novo. Os passos "recarrega" e "abre, edita e salva" não foram vistos falhar sozinhos, mas por leitura falhariam: depois do reload o dado só vem do servidor, então POST ou PATCH não enviado derruba os dois. Nenhuma mutação foi feita.
- CA-3 (limites): o componente prova só o atributo maxLength; o limite no servidor está nos testes da API (spec 04). As regras são as das tarefas (200 e 50.000, mesmos valores de MAX_TITLE_LENGTH e MAX_DESCRIPTION_LENGTH).
- CA-10 e foco preso só valem no navegador real (e2e); o polyfill do jsdom só abre e fecha pelo atributo open e não mascara isso. A aparência (CA-12) ninguém mediu; a raia otimista (Novo cartão desabilitado, cartão otimista não abre) é coerente com o card ("o estado volta") e está registrada nas decisões.
- CA-13: quem protege a fronteira é o teste estrutural (mutação feita e desfeita: com `todo-error` de volta em new-lane-form.tsx ele falhou; arquivo restaurado, diff vazio). O e2e de cor passava antes da correção, porque o CSS de `todos` é carregado em todas as rotas: ele só garante que o visual do erro do Kanban é igual ao da agenda, não que o CSS seja independente. O "aberto direto" do texto do CA-13 não prova o defeito. O e2e mede estilo computado (a skill sdd-e2e desaconselha); aceito aqui por ser comparação com a agenda, sem cor fixa.

Veredito: APROVADO
