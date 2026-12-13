# Evidências

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/kanban/tests/quadro-estados.test.tsx › "CA-1: mostra as raias na ordem, cada uma como região com a quantidade e os cartões na ordem" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "Jornada: kanban" › "vê as três raias do quadro padrão lado a lado, na ordem" | provado |
| CA-2 | componente | apps/web/src/domains/kanban/tests/quadro-estados.test.tsx › "CA-2: com a resposta pendente mostra o carregando e nenhuma raia" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/quadro-estados.test.tsx › "CA-3: erro ao carregar mostra o alerta e "Tentar de novo" traz o quadro e tira o erro" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/quadro-estados.test.tsx › "CA-4: raia sem cartões mostra "Nenhum cartão" e a contagem 0" | provado |
| CA-5 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-5: o quadro rola na horizontal, raia a raia, e a página não rola de lado" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-6: um nome válido, aparado, aparece no fim na hora e vai ao servidor; o campo fecha" | provado |
| CA-6 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "Jornada: kanban" › "cria uma raia com nome único, recarrega e ela continua no fim" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-7: nome %s mostra o erro e não envia" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-7: o campo não aceita mais de 50 caracteres" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-8: com 10 raias o botão fica desabilitado e o motivo está no texto da tela" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-9: recusa por %s desfaz a raia, devolve o nome ao campo e mostra o alerta" | provado |
| CA-10 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-10: Enter duas vezes seguidas e clique duplo enviam uma requisição só" | provado |
| CA-11 | componente | apps/web/src/domains/kanban/tests/quadro-estados.test.tsx › "CA-11: as raias são regiões nomeadas, os cartões são itens de lista e a contagem está na descrição" | provado |
| CA-12 | visual | localhost: /kanban, desktop e celular, estados carregando, erro, raia vazia e campo de nova raia | aprovado |
| CA-13 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-13: Esc fecha o campo e o foco volta ao botão "+ Nova raia"" | provado |
| CA-13 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-13: "Cancelar" fecha o campo e o foco volta ao botão "+ Nova raia"" | provado |
| CA-13 | componente | apps/web/src/domains/kanban/tests/quadro-raias.test.tsx › "CA-13: depois de criar a raia o foco volta ao botão "+ Nova raia"" | provado |
| CA-14 | componente | apps/web/src/domains/kanban/tests/quadro-estados.test.tsx › "CA-14: carregando mostra três blocos com a forma de raia, nenhuma linha de esqueleto da lista e o texto para leitor de tela" | provado |
| CA-14 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-14: carregando, os três blocos têm a largura e a altura mínima de uma raia real" | provado |
| CA-15 | e2e | apps/e2e/tests/layout-kanban-largura.spec.ts › "CA-15: com 3 raias, dividem a largura por igual e a última termina na borda direita do "+ Novo cartão"" | provado |
| CA-15 | e2e | apps/e2e/tests/layout-kanban-largura.spec.ts › "CA-15: com 10 raias, cada uma tem 20rem e o quadro rola na horizontal, não a página" | provado |
| CA-15 | e2e | apps/e2e/tests/layout-kanban-largura.spec.ts › "CA-15: carregando, os três blocos do esqueleto esticam como as raias" | provado |
| CA-15 | e2e | apps/e2e/tests/layout-kanban-largura.spec.ts › "CA-15: a 375 px a raia tem min(20rem, 85vw) e o quadro encaixa no início de cada raia" | provado |
| CA-15 | visual | localhost: /kanban a 1280 px com 3 raias (esticadas até o "+ Novo cartão") e a 375 px | conferir |

Notas (rodada 2, CA-15):
- Li os quatro testes: medem caixas reais (largura igual, borda direita contra o botão, 20rem com 10 raias, esqueleto, 375 px); a raia fixa em 20rem os reprovaria (3 raias e esqueleto). Mutação não refeita; confio no "falhou sem a mudança" das tarefas 6.1 e 6.3. O de 10 raias e o de 375 px já passavam antes (guardas, dito na tarefa).
- A aparência final (CA-15 e o conjunto da barra) fica com o desenvolvedor no localhost: conferir.

Notas:
- Mutação feita na revisão e desfeita (conferida por `cmp`): `min-height` do esqueleto 8rem para 4rem faz o e2e do CA-14 falhar (altura 51 px menor que a mínima da raia); sem o `focus()` em `new-lane-form.tsx` os três testes do CA-13 falham.
- Não medida: fundo `var(--color-surface)` e raio 6 px do esqueleto (CA-14) não têm teste; ficam na aprovação visual do desenvolvedor. A trava `busy` do CA-10 é redundante com o formulário que fecha ao enviar, mas o teste a exerce de verdade (envios no mesmo tick) e é aceitável como defesa.
- Spec não é refatoração: sem `## Comparação com a base`. Suíte completa não foi rodada de novo (valores do implementador).

Veredito: APROVADO
