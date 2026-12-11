# Evidências

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "Dia: exibe ficha compacta com destino ao vivo, reserva o slot na lista e remaneja sem copiar mantendo o dia aberto" | provado |
| CA-1 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "cancela o arrasto ao apertar Esc ou soltar fora de um dia válido, devolvendo a tarefa sem chamar a API" | provado |
| CA-1 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "Semana: arrasta tarefa entre colunas, remove origem e projeção de atraso e ordena no destino" | provado |
| CA-1 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "ignora toque (celular), campos internos, edição suja e PATCH já em voo" | provado |
| CA-1 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "exibe erro visível e mantém a tarefa no dia original quando o servidor falha ao remanejar" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "no Dia, arrasta uma tarefa até outro dia da faixa: ela sai da lista atual sem copiar e persiste no destino" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "na Semana, arrasta uma tarefa de uma coluna para outra e persiste ao recarregar" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-12: opera formulário, filtros e conclusão por teclado no tema escuro" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-3: mantém título longo e controles utilizáveis sem overflow em larguras estreitas" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-2 | e2e | apps/e2e/tests/pagina-inicial.spec.ts › "a página inicial carrega e enxerga a api pelo rewrite" | provado |
| CA-3 | unitário | apps/web/src/features/todos/estrutura.test.ts › "CA-3: o painel e os detalhes são orquestradores pequenos e os demais arquivos ficam em até 250 linhas" | provado |
| CA-4 | unitário | apps/web/src/features/todos/estrutura.test.ts › "CA-4: nenhum componente ou hook importa o painel, e a ficha usa o que o hook de arrasto exporta" | provado |

Notas:
- Nenhum arquivo de teste existente aparece no `git diff f5d189e`/`git status` (só `estrutura.test.ts` é novo); `use-todo-drag.ts` sem diff; e2e, API e contracts sem diff. Nenhuma expectativa mudou.
- Conferência independente de DOM: extraí de `todos-panel.tsx` e `todo-details.tsx` da base e dos arquivos novos todos os `className`, `aria-*`, `data-*`, `role`, `type`, `id`, `htmlFor`, com contagem. Resultado idêntico, exceto `data-dragging={draggingId === todo.id || undefined}` virar `data-dragging={isDragging || undefined}` (prop prevista na proposta). Nenhuma classe, aria ou data mudou.
- Painel 295 linhas, detalhes 64, maior arquivo novo 158 (≤ 250). Único import de `./todos-panel` fora de testes: nenhum.
- Os resultados da suíte (Vitest 188, e2e 9, repeat-each=2) vêm do relatório do implementador e não foram rodados de novo.

Veredito: APROVADO
