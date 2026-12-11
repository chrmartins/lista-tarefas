# Alvos de toque seguem o DESIGN.md

Card: TESTE-14
Base: 4e71cab9b5c185d5fe5af6f80b435515fce4b6a4
Aprovação visual: não
Tipo: correção de defeito (primeiro o teste que falha)

## Contexto

O `DESIGN.md` (seção de alvos de toque) pede, em `pointer: coarse`: botão Detalhes com 32 px e botões do painel com 36 px. Medido a 375 px, o Detalhes tem 34x24 e Editar, Salvar, Cancelar e os botões da confirmação de exclusão (Excluir e Cancelar) têm 24 px de altura. Causa, em `apps/web/src/app/globals.css`: o bloco `@media (pointer: coarse)` (linha ~1176: `.todo-details-button` 32 px; `.todo-edit-actions button`, `.todo-edit-button` e `.todo-save-button` 36 px) tem a mesma força das regras base que vêm depois (`.todo-details-button` ~1226, `.todo-edit-actions button` ~1478, `.todo-save-button` ~1488, todas com 24 px), e as vence. O comentário em `.todo-details-button` ("de propósito") está errado: vale o `DESIGN.md`, e o comentário sai.

Quem usa as classes: `todo-details-button` e a lixeira em `todo-item.tsx`; `todo-edit-button` (Editar) em `todo-details-read.tsx`; `todo-save-button` (Salvar) e `todo-edit-actions` (Cancelar) em `todo-details-edit.tsx`; Excluir/Cancelar em `delete-confirm.tsx` (na linha e no rodapé do painel, `todo-edit-actions`); `todo-discard-prompt.tsx` também usa `todo-edit-actions`.

## O que muda

- `globals.css`: as regras de toque de Detalhes e dos botões do painel passam a valer depois das bases (mover para depois delas, sem aumentar a força do seletor além do necessário). O comentário de `.todo-details-button` sai.
- Teste e2e novo medindo a caixa dos botões em emulação de toque (375 e 320 px, Dia e Semana), escrito antes e visto falhar.
- No mouse nada muda: tamanho, posição e estilo iguais à base (comparado em "Comparação com a base"; o e2e só guarda o piso de 24 px).

## Fora do escopo

- Redesenho, outras dependências e outros componentes; selo de importância e lixeira (já cumprem 32 px); `css.test.ts` e `use-todo-drag.ts` não são tocados.
- Tamanho de fonte e preenchimento dos botões no toque (decisão do desenvolvedor: só `min-width`/`min-height` no toque; fonte e preenchimento como hoje).

## Critérios de aceite

- **CA-1** Dado o toque (`pointer: coarse`) a 375 px, no Dia, quando a pessoa vê uma tarefa, então o botão Detalhes mede ao menos 32 px de largura e de altura.
- **CA-2** Dado o toque a 375 px, na Semana, quando a pessoa vê uma tarefa, então o botão Detalhes mede ao menos 32 px de largura e de altura.
- **CA-3** Dado o toque a 375 px, quando o painel de Detalhes abre, então Editar mede ao menos 36 px de altura; ao editar, Salvar e Cancelar medem ao menos 36 px de altura.
- **CA-4** Dado o toque a 375 px, quando a confirmação de exclusão abre (pela lixeira da linha e pelo painel), então Excluir e Cancelar medem ao menos 36 px de altura.
- **CA-5** Dado o toque a 320 px, no Dia e na Semana, quando a tarefa tem título longo e Detalhes aberto/fechado, então a linha não ganha rolagem horizontal, Detalhes e lixeira ficam na mesma linha do título no Dia, e o título não é cortado além do que a base já cortava (comparado em "Comparação com a base").
- **CA-6** Dado o toque, quando o painel está em edição a 320 px, então Salvar e Cancelar cabem na largura do painel sem rolagem horizontal.
- **CA-7** Dado o mouse (`pointer: fine`) a 1280 px, quando a pessoa vê Detalhes e os botões do painel (Editar, Salvar, Cancelar) e da confirmação (Excluir, Cancelar), então cada um mede ao menos 24 px de altura e de largura (piso do `DESIGN.md`).
- **CA-8** Dado o mouse a 1280 px, quando se compara com a base do card, então tamanho, posição e estilo de Detalhes, Editar, Salvar, Cancelar e da confirmação não mudam (comparação em worktree da base, registrada na seção "## Comparação com a base" do `tarefas.md`; sem teste automatizado) (visual)
- **CA-9** Dado o toque a 375 px, quando a edição está suja e a pessoa sai da tarefa e aparece "Descartar alterações?", então Descartar e Continuar editando medem ao menos 36 px de altura.

## Decisões do desenvolvedor

- O `DESIGN.md` manda sobre o comentário do CSS; o comentário sai (card).
- Aprovação visual: não (pedido do orquestrador).
- Respostas às perguntas: (1) "sem quebrar a linha" = sem rolagem horizontal e Detalhes+lixeira na mesma linha do título no Dia, com o corte do título comparado com a base; (2) aplicar só `min-width`/`min-height` no toque, fonte e padding como hoje; (3) o aviso de descarte também passa a 36 px.

## Decisões tomadas sem consulta

- Teste em arquivo novo `apps/e2e/tests/alvos-de-toque.spec.ts` (mesmo padrão de `layout-formularios.spec.ts`: mede `boundingBox()`, nunca estilo computado); a jornada do card (`jornada-agenda.spec.ts`) não ganha casos de borda de medida.
- Emulação de toque com `test.use({ hasTouch: true, isMobile: true })`, e o teste confere antes que `matchMedia('(pointer: coarse)').matches` é verdadeiro, para não passar em falso.
- Os critérios medem "ao menos" 32/36 px (a regra é `min-*`); o 24 px da base vira o piso.
- A remoção do comentário e a ordem das regras no CSS não viram critério nem teste (não são comportamento; `css.test.ts` fica intocado): o revisor confere no diff.
- CA-5 a CA-7 nascem como guarda: devem passar já na base; só CA-1 a CA-4 falham antes da correção. CA-8 é conferido por comparação, não por teste.
