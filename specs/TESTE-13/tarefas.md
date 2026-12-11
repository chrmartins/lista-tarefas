## Mapa
- Tocar: `apps/web/src/app/globals.css` (`.todo-item` base ~855; bloco "Lista num bloco único" ~1907-1931; `.skeleton-row` ~1043; mover o fundo para `.week-day-list .todo-item` ~461); `DESIGN.md` (Superfícies e "Lista num bloco único"); `apps/e2e/tests/acessibilidade.spec.ts` (teste do ícone Detalhes ~365-412 lê `li.backgroundColor`).
- Exemplo: helper `solidBackground` e `contrastSamples` no CA-11 de `apps/e2e/tests/acessibilidade.spec.ts` (~243-300); `seedTodos`, `item`, `respond`, `abrirMenu` no mesmo arquivo.
- Testes atuais: `apps/e2e/tests/{jornada-tarefas,jornada-agenda,acessibilidade,layout-formularios}.spec.ts`; `apps/web/src/app/css.test.ts` (guarda o CSS do arrasto: `.todo-item[data-draggable`, `.todo-item[data-dragging` devem continuar); testes de componente em `apps/web/src/features/todos/*.test.tsx` não afirmam fundo (conferido: nenhum cita `surface`/`#2B3042`).
- Focados: `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e` (ou `pnpm test:e2e acessibilidade`); `pnpm --filter @lista-tarefas/web test css`. Portas 3000/3001 ocupadas: não matar.

## 1. CSS
- [x] 1.1 Mover `background: var(--color-surface)` da regra base `.todo-item` para `.week-day-list .todo-item`; no Dia a linha fica transparente (CA-1, CA-6)
- [x] 1.2 Conferir o separador `.todo-list > .todo-item + .todo-item` sobre `#161616` e ajustar a mistura só se ficar invisível (CA-2)
- [x] 1.3 `.skeleton-row` do Dia sem fundo azul (barras com mistura sobre o backdrop, não sobre `--color-surface`) (CA-8)
- [x] 1.4 Remover o que ficar órfão (cantos de bloco que não servem mais ao hover/slot; mantenha o que `css.test.ts` guarda do arrasto) e rodar `pnpm --filter @lista-tarefas/web test css`

## 2. Testes
- [x] 2.1 Teste do CA-1: em `acessibilidade.spec.ts`, no Dia, `ul[aria-label="Tarefas"]` e `li.todo-item` com `backgroundColor` de alfa 0 e fundo sólido ancestral igual ao do cartão/página (sem prender o valor) — falhou sem a mudança
- [x] 2.2 Teste do CA-2: com 2 tarefas, o segundo `li` tem `borderTopWidth` 1px, cor de alfa > 0 e diferente do fundo sólido da página; o primeiro não precisa — falhou sem a mudança (borda removida)
- [x] 2.3 Teste do CA-3: contraste contra o fundo sólido real do título pendente e concluído, selo de atraso, Detalhes, lixeira, selos Alta/Média/Baixa (texto 4,5:1; ícones/bordas 3:1), borda da caixa 3:1 e anel de foco do teclado 3:1 (reaproveitar `solidBackground`) — falhou sem a mudança (fundo claro na linha)
- [x] 2.4 Teste do CA-5: abrir a lixeira de uma tarefa e medir contraste do texto "Excluir esta tarefa?" e dos botões contra o fundo sólido real — falhou sem a mudança (texto escurecido)
- [x] 2.5 Teste do CA-6: na Semana, `li.todo-item` com fundo opaco (alfa 1); Mês não tem `ul.todo-list` (nada a medir além disso) — falhou sem a mudança (fundo da Semana removido)
- [x] 2.6 Ajustar o teste antigo do ícone Detalhes/foco (`acessibilidade.spec.ts` ~412) para medir contra o fundo sólido real em vez de `li.backgroundColor`; mesma expectativa
- [x] 2.7 Prova do CA-4 (suítes existentes, sem teste novo): rodar sem mudar expectativas `jornada-tarefas`, `jornada-agenda` (inclui arrastar) e os testes de componente de marcar, detalhes, editar, excluir, importância e remanejar; nenhum teste novo
- [x] 2.8 Jornada e2e: estender a jornada de `jornada-tarefas.spec.ts` com um passo "a lista não tem fundo azul e as ações continuam à vista" só se já houver passo que carregue a lista (reuse; não criar jornada nova) (CA-1, CA-3)

## 3. Documentação
- [x] 3.1 Atualizar `DESIGN.md`: "Superfícies" (tarefas no Dia direto sobre `#161616`; `#2B3042` para campos, faixa, Semana, Mês, busca) e "Lista num bloco único" (sem bloco no Dia; separador fino mantido), com origem `<!-- dono, TESTE-13 -->`

## 4. Ajuste: teste do CA-11 da caixa de marcar mede contra o fundo real
- [x] 4.1 Prova do defeito: com a borda da caixa escurecida para `#5f5f5f` (3,3:1 sobre preto, 2,8:1 sobre `#161616`), a medição antiga contra `check.parentElement` passa e a corrigida falha (2,83 < 3) — falhou sem a mudança
- [x] 4.2 Em `acessibilidade.spec.ts`, o teste "CA-11: mantém contraste AA de texto, componentes e foco no tema escuro" mede a borda da caixa contra `solidBackground(check.parentElement)` (primeiro ancestral com alfa > 0), mesma expectativa (>= 3); CSS restaurado após a prova
- [x] 4.3 Remover a dívida correspondente de `specs/aprendizados.md` e da `proposta.md`; acertar `pr.md`

## 5. Ajuste: hover cinza neutro no Dia
Fatos conferidos: em `globals.css` (~879) a regra base `.todo-item:hover:not(.is-exiting)` usa `--color-surface-hover` e vale para Dia e Semana (a Semana herda dela); busca (`.search-result:hover` ~2127), Mês (~597), filtros e menus têm regras próprias e não mudam. O `DESIGN.md` não cita o hover da linha por nome (só "hover só em `(hover: hover)`", mantido); conferir "Superfícies" (~48).
- [x] 5.1 Em `globals.css`, dentro do mesmo `@media (hover: hover) and (pointer: fine)`, sobrescrever o hover só no Dia (ex.: `.todo-list:not(.week-day-list) > .todo-item:hover:not(.is-exiting)`, ou deixar a base no cinza e devolver `--color-surface-hover` em `.week-day-list .todo-item:hover`; escolher o que não deixar declaração órfã) com `background: color-mix(in srgb, var(--color-ink) 8%, var(--color-backdrop))`; ajustar a porcentagem se algum contraste cair abaixo de AA (CA-9, CA-10)
- [x] 5.2 `DESIGN.md`: registrar o hover cinza neutro da linha do Dia (e que Semana/Mês/busca/menus seguem com `--color-surface-hover`), com origem `<!-- dono, TESTE-13 -->`; só se já houver texto sobre o hover da linha, senão acrescentar uma linha em "Superfícies"
- [x] 5.3 Teste do CA-9: em `acessibilidade.spec.ts` (grupo "lista do Dia sem fundo próprio"), `page.hover` na linha do Dia; ler `backgroundColor` do `li` (alfa > 0), canais R, G, B com diferença pequena (<= 8) e valor diferente do `--color-surface-hover` lido de `getComputedStyle(document.documentElement)`; depois, na Semana, `page.hover` numa linha e o fundo igual ao `--color-surface-hover` — falha sem a mudança (hoje o Dia é azul) — falhou sem a mudança
- [x] 5.4 Teste do CA-10: com o mouse sobre a linha, medir a razão contra o fundo REAL do hover (se o fundo tiver alfa < 1, compor sobre `fundoCartao` antes de medir; `solido` hoje só devolve a cor sem compor): título pendente e concluído (>= 4,5; hover em cada linha), `Detalhes de ...` e `Excluir ...` (>= 3), selo de importância (>= 4,5) e `.todo-overdue-label` da tarefa "Atrasada de ontem" (>= 4,5) — falha sem a mudança só se o azul reprovar; a prova principal do CA-9 é a que falha — falhou sem a mudança
- [x] 5.5 Atualizar `evidencias.md` (CA-7 visual com a nova cor; CA-9 e CA-10) e a linha "o hover da linha continua" de `pr.md`
