# Evidências: TESTE-13

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-1: a lista e as linhas do Dia não têm fundo próprio, só o do cartão escuro" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" › "a linha não tem fundo azul e as ações continuam à vista" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-2: cada linha depois da primeira tem borda superior de 1 px visível" | provado |
| CA-3 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-3: textos, ícones, selos, caixa e foco passam AA contra o fundo escuro real" | provado |
| CA-4 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-5 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-5: a confirmação de excluir passa AA contra o fundo escuro real" | provado |
| CA-6 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-6: na Semana as linhas continuam com fundo opaco" | provado |
| CA-9 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-9: o hover da linha do Dia é cinza neutro, diferente do azul; na Semana continua o azul" | provado |
| CA-10 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-10: no hover do Dia, textos e ícones passam AA contra o fundo real do hover" | provado |
| CA-7 | visual | localhost: Dia › passar o mouse sobre uma linha (hover cinza neutro #262626, faixa reta) | conferir |
| CA-8 | visual | localhost: recarregar o Dia (esqueleto) e arrastar uma tarefa (slot tracejado) | conferir |

Veredito: APROVADO

## Notas

- Rodada 2 (ajuste 5, hover cinza neutro): CA-9 e CA-10 provados em e2e; CA-7 segue `conferir` (cor `#262626`, faixa reta), só o desenvolvedor aprova. Hover final medido pelo implementador: `#262626`.
- CA-9: a asserção "neutro" (R, G, B com diferença <= 8) já reprova o azul `#363a4b` (diferença 21), então "diferente do azul" é redundante e nunca falharia sozinha; é inofensiva. O trecho da Semana roda depois e tem espera própria: se a regra `.week-day-list .todo-item:hover` sumisse, a Semana herdaria o cinza e o poll estouraria, então é prova real, apesar de não ter sido vista falhando isolada. Suficiente; sem tarefa nova.
- CA-10: mede contra o fundo real do hover (primeiro ancestral com alfa > 0, composto sobre o cartão se alfa < 1), com o mouse na linha certa; cobre título pendente e concluído (a cor está no próprio `li`, `.todo-item.is-done`), Detalhes, Excluir (3:1), selo e "Atrasada desde" (4,5:1). Limite: se o hover não fosse aplicado, mediria contra o cartão e passaria; quem garante o hover é o CA-9.
- Globals.css: o único diff de hover é a regra base (cinza) e a nova `.week-day-list .todo-item:hover` (azul); Mês, busca, menus e filtros sem diff. `css.test.ts` e `use-todo-drag.ts` sem diff. DESIGN.md "Superfícies" coerente (diz "cerca de `#272625`", o medido é `#262626`: trivial).
- Para o fechamento corrigir em `pr.md`: linha 39 (CA-7) cita o hover `#363a4b`, deve dizer cinza neutro `#262626`; linha 19 e 51 falam de "hover vira faixa reta" (ok); confira se o resumo dos critérios lista CA-9 e CA-10.

- CA-3 e CA-5: os testes novos medem contra o fundo sólido real (sobem até o primeiro ancestral com alfa > 0, que é o cartão `#161616`), não contra preto nem transparente. Os valores medidos existiriam também com o fundo azul antigo (texto claro passa AA nos dois), então o teste prova a legibilidade sobre o fundo real, mas não "detecta" a remoção do azul: quem prova isso é o CA-1. Está correto assim.
- A prova do CA-3 não depende do teste antigo da caixa de marcar: a borda da caixa é medida no CA-3 novo contra `solido(node.parentElement)` (real).
- CA-4: suítes existentes passam sem mudar expectativas (o implementador rodou tudo: web 199, api 88, e2e 16, aceite e jornada com repeat 2). `use-todo-drag.ts`, `css.test.ts` e o CSS do arrasto sem diff. Em `acessibilidade.spec.ts` só mudou, no teste antigo, a origem do fundo do ícone Detalhes (autorizado pela tarefa 2.6; expectativa `>= 3` igual).
- CA-6: o diff só adiciona o fundo em `.week-day-list .todo-item`; Mês não tem `ul.todo-list`; busca, painel de Detalhes e faixa de dias sem diff.
- Cantos retos: não é além do pedido. A proposta mandava remover declarações órfãs ("cantos arredondados do bloco que só existiam para o fundo") e checar se serviam ao hover. Na base as linhas do meio já tinham `border-radius: 0`; só a primeira, a última e a única tinham cantos de 6 px (do bloco). A consequência é que o hover da primeira/última linha agora é faixa reta como as demais; isso está em "Decisões tomadas sem consulta" e cai no CA-7 (visual), onde o desenvolvedor confere. Não precisa de pergunta separada.
- Dívida (não reprova): o teste antigo "CA-11: mantém contraste AA de texto, componentes e foco no tema escuro" mede `checkbox: ratio(borda, check.parentElement.backgroundColor)`; com a linha transparente isso vira contra preto. Não deixa o critério "controles legíveis" sem prova (o CA-3 novo cobre a caixa contra o fundo real), então foi para `## Dívidas encontradas`, sem tarefa.
- Aparência não medida pela base: a spec não é refatoração e não foi pedida comparação; a aparência é conferida pelo desenvolvedor (CA-7 e CA-8).
