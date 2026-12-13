## Mapa
- Tocar: `apps/web/src/domains/kanban/raia/{lane-menu,rename-lane,delete-lane-confirm}.tsx` (novos), `quadro/lane.tsx`, `dados/{kanban-api,use-board}.ts` (renomear, mover raia, apagar com `moveCardsTo`), `kanban.css`, `domains/kanban/tests/raias-*.test.tsx`, `apps/e2e/tests/jornada-kanban.spec.ts` e `layout-navegacao.spec.ts`, `DESIGN.md`.
- Exemplo: `domains/todos/tarefa/delete-confirm.tsx` (foco em Cancelar, Esc, envio duplo) e `todo-discard-prompt.tsx`; `components/menu-button.tsx`; `components/ui/select.tsx`; `dados/write-queue.ts` (07); `domains/todos/criar/use-new-todo-form.ts` (campo com validação); `apps/e2e/tests/alvos-de-toque.spec.ts` (medição de alvos de toque).
- Testes atuais: `domains/kanban/tests/*` (05 a 07), `alvos-de-toque.spec.ts` (a regra de 32 px vale para o Kanban também).
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Dados

- [x] 1.1 `renameLane`, `moveLane`, `deleteLane` (com `moveCardsTo`) em `kanban-api.ts` e `dados/use-lane-actions.ts` (arquivo novo, em vez de `use-board.ts`), otimistas pela fila da 07 (apagar com cartões move os cartões no cache para o fim do destino)
- [x] 1.2 Teste do CA-7: componente, os três verbos com 400, 409, 404 e rede: reverte o cache (raia e cartões) e `role="alert"`; no 404 recarrega — falhou sem a mudança, em cada verbo (visto: sem a reversão de cada verbo, sem o recarregar no 404 e sem a mensagem)

## 2. Menu e renomear

- [x] 2.1 `lane-menu.tsx` e `rename-lane.tsx` (campo inline, Salvar/Cancelar/Enter/Esc, foco); ligar no cabeçalho da raia
- [x] 2.2 Teste do CA-1: componente, renomear salva (aparado), Esc e Cancelar descartam, o nome muda na hora e o `PATCH` sai — falhou sem a mudança (visto: sem a mudança na hora, sem o aparo, Esc que não cancela; o botão Cancelar só falhou junto com o foco de volta ao ⋯; o conteúdo do PATCH não foi mutado)
- [x] 2.3 Teste do CA-2: componente, vazio e espaços não enviam, `maxLength` 50, nome aparado — falhou sem a mudança, em vazio e em só espaços
- [x] 2.4 Teste do CA-3: componente, mover para a direita e para a esquerda, `disabled` nas pontas, foco no menu da raia movida e `POST …/move` com a posição certa — falhou sem a mudança, nos dois sentidos (visto: sentido invertido, `disabled` de cada ponta; o foco no ⋯ NÃO foi visto falhar: o `MenuButton` já o devolve ao ⋯ e o código de foco do fluxo é só reforço)
- [x] 2.5 Teste do CA-8: componente, dois movimentos rápidos com respostas invertidas: pedidos na ordem e tela no último — falhou sem a mudança (visto: sem a fila; e, no caso da 1ª falhar com a 2ª na fila, sem o recarregar quando a fila não está ociosa)

## 3. Apagar

- [x] 3.1 `delete-lane-confirm.tsx`: sem cartões e com cartões (contagem em texto, `Select` de destino, "Mover e apagar"), foco em Cancelar, Esc cancela, envio duplo travado, só uma confirmação aberta no quadro
- [x] 3.2 Teste do CA-4: componente, raia vazia: confirmação com foco em Cancelar, Apagar remove, Cancelar e Esc não — falhou sem a mudança, em cada caminho (visto: sem o foco em Cancelar, Esc que não cancela, Apagar sem remover; o botão Cancelar só falhou junto com o foco de volta ao ⋯)
- [x] 3.3 Teste do CA-5: componente, 3 cartões: o texto diz 3, o seletor lista só as outras raias, "Mover e apagar" manda `moveCardsTo` e os cartões vão para o fim na ordem; não há botão "Apagar" sem destino — falhou sem a mudança
- [x] 3.4 Teste do CA-6: componente, uma raia só: "Apagar raia" desabilitado e o motivo no texto — falhou sem a mudança
- [x] 3.5 Teste do CA-9: componente, duplo clique em "Apagar" e em "Mover e apagar": um `DELETE` só — falhou sem a mudança (visto: sem a raia sair do cache antes do pedido; o 2º clique não acha o que apagar. Não há trava extra: tirei a que existia porque nenhum teste a fazia falhar)
- [x] 3.6 Teste do CA-10: componente, abrir a confirmação de outra raia fecha a primeira — falhou sem a mudança

## 4. Jornada e e2e

- [x] 4.1 Teste do CA-1, CA-3, CA-4 e CA-5 (e2e): em `jornada-kanban.spec.ts`, passos "renomeia a raia que criou", "move a raia para a esquerda e recarrega", "tenta apagar a raia com um cartão e move o cartão para Feito", "apaga a raia vazia" (a jornada termina com as raias do início) — falhou sem a mudança (visto: Enter que não salva, sentido de mover invertido, apagar sem destino, foco no título depois de apagar; o foco no ⋯ depois de mover não falhou sem o código do fluxo, pelo mesmo motivo do 2.4)
- [x] 4.2 Teste do CA-11 (e2e): em `layout-navegacao.spec.ts`, 375 px com `hasTouch`: menu e confirmação dentro da tela e botões com `boundingBox` de pelo menos 32 px — falhou sem a mudança (visto: ⋯ da raia encolhido e botões da confirmação encolhidos; o "dentro da tela" não foi mutado)
- [x] 4.3 `DESIGN.md`: menu da raia, confirmação de apagar com cartões e o motivo da última raia desabilitada

## 5. Ajuste: lint do e2e

- [x] CA-13 em `jornada-kanban.spec.ts`: sem `new Function`; a sonda `.todo-error` é criada no `page.evaluate` e medida com `locator.evaluate(estilo)` (mesma função dos dois lados); lint 0 avisos, e2e 47 ok, e o teste falha com a cor do `.kanban-alert` quebrada.
