# Evidências: Trocar os controles feitos à mão por componentes shadcn/ui

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/menus.test.tsx › "Filtros e mês/ano ficam fechados em menus e abrem logo abaixo do botão" | provado |
| CA-1 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "ignora toque (celular), campos internos, edição suja e PATCH já em voo" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-11: mantém contraste AA de texto, componentes e foco no tema escuro" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-12: opera formulário, filtros e conclusão por teclado no tema escuro" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" | provado |
| CA-2 | e2e | apps/e2e/tests/pagina-inicial.spec.ts › "a página inicial carrega e enxerga a api pelo rewrite" | provado |
| CA-3 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-3: os botões de ação vêm do Button e mantêm nome acessível e aria-*" | provado |
| CA-3 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-3: Limpar busca e Desfazer também vêm do Button" | provado |
| CA-4 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-4: os campos vêm de Input, Select e Textarea nativos e mantêm rótulo, aria-invalid e aria-describedby" | provado |
| CA-5 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-5: a caixa da tarefa é um input checkbox nativo do Checkbox, com o título como nome, focável e marcada por clique" | provado |
| CA-6 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-6: o aviso de exclusão é status, o erro é alert e as confirmações são alertdialog inline, todos Alert" | provado |
| CA-7 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-7: os gatilhos dos menus são Button e o painel vem logo depois do gatilho" | provado |
| CA-7 | componente | apps/web/src/features/todos/menus.test.tsx › "Esc fecha o menu e devolve o foco ao botão; clicar fora também fecha" | provado |
| CA-7 | componente | apps/web/src/features/todos/menus.test.tsx › "com o menu fechado, o botão Filtros diz quantos filtros estão ativos" | provado |
| CA-8 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-8: apertar e mover o ponteiro sobre o seletor de importância não abre a ficha nem remaneja" | provado |
| CA-8 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "Dia: exibe ficha compacta com destino ao vivo, reserva o slot na lista e remaneja sem copiar mantendo o dia aberto" | provado |
| CA-8 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "Semana: arrasta tarefa entre colunas, remove origem e projeção de atraso e ordena no destino" | provado |
| CA-8 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "no Dia, arrasta uma tarefa até outro dia da faixa: ela sai da lista atual sem copiar e persiste no destino" | provado |
| CA-10 | e2e | apps/e2e/tests/layout-formularios.spec.ts › "CA-10: campos do formulário e da edição mantêm o layout em ${largura} px" | provado |
| CA-9 | visual | localhost: Dia, Semana e Mês › Detalhes aberto, menus "Mês e ano" e "Filtros" abertos, confirmação de exclusão, aviso com Desfazer | conferir |

Veredito: APROVADO

## Notas

- Refatoração: nenhum teste existente foi alterado (`git status` não mostra arquivo de teste modificado; os testes novos estão em `componentes-ui.test.tsx` e `estrutura.test.ts`). `use-todo-drag.ts` e `package.json`/`pnpm-lock.yaml` sem diff. Select e Checkbox seguem nativos; `Alert` é inline, sem Radix, sem `inert`; `MenuButton` mantido; botões de domínio não trocados.
- CA-1 e CA-2 são suíte antiga reaproveitada: a prova é ela passar inalterada (resultado informado pelo implementador; não rodei de novo).
- CA-8, seletor: o teste novo usa os mesmos eventos de ponteiro do arrasto que funciona em `agenda-remanejar.test.tsx` (distância acima do limiar de 6 px), então a ausência da ficha prova o bloqueio e não um gesto curto. Ele passaria mesmo antes da troca (o select já era nativo); protege contra regressão no `isDragBlockedTarget`/`Select`, que é o que o desenvolvedor pediu.
- CA-5: o Espaço não é simulável no jsdom; o teste confere foco e clique, e o Espaço é coberto pelo e2e de teclado (CA-12 de `acessibilidade.spec.ts`).
- CA-9 (visual): abrir `localhost:3000` e olhar Dia (linha com Detalhes/lixeira, painel em Editar, aviso "Tarefa excluída." com Desfazer, confirmação inline), Semana, Mês e os menus "Mês e ano" e "Filtros": botões fantasma sem borda, raio de 6 px, foco com contorno caramelo, `:active` com leve encolhimento. Aprovação visual não foi pedida.

- Rodada 2 (ajuste pós-entrega): nenhum teste antigo alterado (`git diff f5d189e` sem arquivo de teste existente; só `layout-formularios.spec.ts` é novo) e `use-todo-drag.ts` sem diff. As quatro mudanças de classe estão no código: `flex-none` nos dois `Input` de `todo-details-edit.tsx`, `w-auto` no `Input` de data e no `Select` de `new-todo-form.tsx`, `rounded-none` nos `Alert` de `delete-confirm.tsx` e `todo-discard-prompt.tsx`.
- CA-10: o teste (um por largura, 1280 e 375 px, mesmo texto de nome com `${largura}`) cria a tarefa por `page.request` com título único, mede por `boundingBox()` altura < 60 px de Título e Data planejada no painel de edição, e que Data e Importância do formulário têm o mesmo `y` (±2 px) e `x` diferentes. Sem `flex-none` a altura passava de ~154 px e sem `w-auto` os campos empilhavam, então falharia; sem sleep nem estilo computado. Tarefa 4.4 tem "— falhou sem a mudança". Não rodei de novo; o resultado é o do implementador.
- Para o desenvolvedor decidir (não decidi): o aviso "Tarefa excluída." e o erro de salvar da edição (`Alert as="p"`) passaram de cantos retos para raio de 6 px. O CA-9 só pede cantos retos nas duas confirmações (`alertdialog`), que estão retas.
