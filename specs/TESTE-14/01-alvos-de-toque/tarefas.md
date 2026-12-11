## Mapa
- Tocar: `apps/web/src/app/globals.css` (blocos `pointer: coarse` ~1176 e bases `.todo-details-button` ~1226, `.todo-edit-actions button`/`.todo-save-button` ~1478-1488; comentário em ~1228); `apps/e2e/tests/alvos-de-toque.spec.ts` (novo).
- Exemplo: `apps/e2e/tests/layout-formularios.spec.ts` (cria tarefa por `page.request.post`, mede `boundingBox()`, laço por largura); nenhum e2e atual usa `hasTouch`/`isMobile`.
- Testes atuais na área: `acessibilidade.spec.ts` (ordem do Tab, 375 px), `jornada-agenda.spec.ts` (confirmação de exclusão, linhas ~270-295), `css.test.ts` (não tocar), `detalhes-edicao.test.tsx`.
- Focados: `WEB_PORT=3100 API_PORT=3101 pnpm test:e2e alvos-de-toque` (repassa o filtro ao Playwright); `pnpm --filter @lista-tarefas/web test css`.
- Atenção: `.week-day-list .todo-actions { min-height: 0 }` tem força maior; a Semana não herda o `min-height: 32px` de `.todo-actions`, só o do botão.

## 1. Teste que falha primeiro
- [x] 1.1 Criar `alvos-de-toque.spec.ts` com `test.use({ hasTouch: true, isMobile: true })`, laço de larguras 375 e 320, tarefa criada pela API com título único e uma segunda com título longo; conferir `matchMedia('(pointer: coarse)')`.
- [x] 1.2 Teste do CA-1: Detalhes do Dia mede ≥ 32 x 32 a 375 px. — falhou sem a mudança
- [x] 1.3 Teste do CA-2: Detalhes da Semana (com e sem descrição) mede ≥ 32 x 32 a 375 px. — falhou sem a mudança
- [x] 1.4 Teste do CA-3: Editar, e depois Salvar e Cancelar do painel em edição, medem ≥ 36 px de altura. — falhou sem a mudança (cada asserção, com `expect.soft`: com a regra de toque zerada, Editar 20,5, Salvar 22 e Cancelar 22 px falharam juntas)
- [x] 1.5 Teste do CA-4: Excluir e Cancelar medem ≥ 36 px na confirmação da lixeira da linha e na do painel. — falhou sem a mudança (as quatro asserções, linha e painel, com `expect.soft`, falharam juntas com a regra zerada)
- [x] 1.6 Teste do CA-5 e CA-6: a 320 px, no Dia e na Semana, sem `scrollWidth > clientWidth` na linha e no painel; no Dia, Detalhes e lixeira na mesma linha do título. — guarda: já passa na base (não se aplica "falhou sem a mudança"); falhou com mutação do CSS
- [x] 1.7 Teste do CA-7: no mouse a 1280 px (contexto sem toque), Detalhes e os botões do painel e da confirmação medem ≥ 24 px de altura e de largura (só o piso do `DESIGN.md`). — guarda: já passa na base (não se aplica "falhou sem a mudança"); falhou com mutação do CSS
- [x] 1.8 Rodar o arquivo e ver CA-1 a CA-4 falharem na base (CA-5 a CA-7 passam). Visto: 4 falhas (CA-1 a CA-4), 2 passaram.

## 2. Correção
- [x] 2.1 Em `globals.css`, mover as regras de toque de `.todo-details-button` e de `.todo-edit-actions button`/`.todo-edit-button`/`.todo-save-button` para depois das bases (só `min-width`/`min-height`; fonte e padding como hoje; o aviso de descarte também chega a 36 px) e apagar o comentário de `.todo-details-button`.
- [x] 2.2 Rodar `alvos-de-toque` e `css.test.ts` e ver tudo passar, com `--repeat-each=3`.

## 3. Comparação com a base
- [x] 3.1 Comparação do CA-8: medir contra a base do card (worktree da base, duas versões em portas alternativas, mesma API simulada): Detalhes, Editar, Salvar, Cancelar e confirmação, no Dia e na Semana, mouse a 1280 e toque a 375 e 320; registrar nesta seção, `## Comparação com a base` (sem teste automatizado).

## Comparação com a base
- Base: 4e71cab9b5c185d5fe5af6f80b435515fce4b6a4 (worktree fora do repo, apagado); duas versões do web (base :3200, nova :3100) sobre a mesma API (:3101) e os mesmos dados; mouse 1280, toque 375 e 320; estados: Dia (3 tarefas: curta, título longo, com descrição) fechado, Detalhes aberto, edição, confirmação de exclusão pela linha e pelo painel, e Semana; 19 estados por largura, botões casados por ordem e nome.
- Diferenças de tamanho ou posição: mouse 1280: nenhuma. Toque 375 e 320, só as pedidas: Detalhes 24 → 32 px de altura (largura igual; y -4 px, centrado na mesma linha; Dia e Semana), Editar, Salvar, Cancelar, Excluir e Cancelar da confirmação 24 → 36 px de altura. Altura da linha, quebra do título longo, posição de Detalhes/lixeira na linha e rolagem horizontal (nenhuma, nem na página) iguais à base.
- Diferenças de estilo: nenhuma de cor, fundo, borda, raio, peso e tamanho da fonte e preenchimento (só `min-height`/`min-width`). Uma exceção sem efeito: a cor da borda de Detalhes na edição a 320 px saiu transparente com tom diferente (`rgba(185,155,125,0)`, alfa 0, invisível), por transição em andamento no instante da captura.
- Não medido: o aviso "Descartar alterações?" (só aparece ao sair da tarefa com a edição suja, não ao Cancelar); usa a mesma regra `.todo-edit-actions button` das demais.

## 4. Revisão 1
- [x] 4.1 Teste do CA-9 (acrescentar `CA-9` à proposta: "Dado o toque a 375 px, quando a edição está suja e a pessoa sai da tarefa e aparece 'Descartar alterações?', então Descartar e Continuar editando medem ao menos 36 px de altura"): escrever, em `alvos-de-toque.spec.ts`, um teste que sujo a edição, dispara o aviso, mede os dois botões e que falhe sem a regra de toque (ver falhar, ou desfazer a regra de `.todo-edit-actions button` no toque). Teste do CA-9 feito — falhou sem a mudança (Descartar e Continuar editando 22 px com a regra zerada).
- [x] 4.2 Em `CA-3` e `CA-4`, ver cada asserção falhar de fato (Salvar, Cancelar, Excluir/Cancelar do painel) desfazendo a regra de toque correspondente, ou separar em testes distintos; anotar o resultado nas tarefas 1.4 e 1.5. Feito: `expect.soft` em CA-3/CA-4/CA-9; regra de toque zerada, todas as asserções falharam; CSS restaurado (diff vazio).
- [x] 4.3 Corrigir as tarefas 1.6 e 1.7: trocar "— falhou sem a mudança" por "— falhou com mutação do CSS" (passam na base, ver 1.8), para a frase não contradizer o registro.
