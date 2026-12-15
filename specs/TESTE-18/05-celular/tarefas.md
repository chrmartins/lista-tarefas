## Mapa
- Tocar: `domains/mural/quadro/{mural-board,mural-header}.tsx` (modo grade, dica), `domains/mural/recado/{note-card,note-menu}.tsx` e `use-note-drag.ts` (desligado na grade), `domains/mural/dados/use-note-actions.ts` (`moveNote`, criar com `position: 0`), `domains/mural/dados/mural-api.ts` (`postMove`), `mural.css` (bloco `@media (max-width: 767px), (pointer: coarse)` depois das bases), `apps/e2e/tests/jornada-mural.spec.ts`, `layout-mural.spec.ts`, `DESIGN.md`.
- Exemplo: `domains/kanban/cartao/card-menu.tsx` e `domains/kanban/dados/use-card-move.ts` (Subir/Descer desabilitados nas pontas, foco no ⋯, anúncio), `apps/e2e/tests/layout-kanban-menus.spec.ts` (menu do último item dentro da janela), `apps/e2e/tests/alvos-de-toque.spec.ts` (medidas de 44 px), protótipo `mural.html` (bloco `@media (max-width: 767px)`, `moveInList`).
- Testes atuais: `domains/mural/tests/*` (o menu do teste de componente roda com `matchMedia` falso = desktop; nada muda), `lib/use-media-query` da 04.
- Também: `mural-celular.css` (novo, o `mural.css` passaria de 250 linhas), `domains/mural/lib/ordem.ts` (ordem da grade), `TOUCH_GRID_QUERY` em `lib/use-media-query.ts`; o `domains/mural/tests/mural-api.ts` ganhou o `move` e o `POST` com `position`.
- Focados: `pnpm --filter @lista-tarefas/web test`; `POSTGRES_PORT=5433 pnpm test:e2e jornada-mural layout-mural`.

## 1. Grade

- [x] 1.1 Modo grade no `mural-board.tsx` e no CSS; dica do toque; "+ Novo recado" abaixo do título
- [x] 1.2 Teste do CA-2 (componente, `tests/mural-celular.test.tsx`, `matchMedia` falso de celular): `pointerdown` e movimento de 30 px com mouse e com toque não mudam a posição nem fazem `fetch`; a alça não existe; mais o e2e do tablet de toque a 900 px em `layout-mural.spec.ts` — falhou sem a mudança

## 2. Ordem

- [x] 2.1 `postMove` e `moveNote` (otimista, fila, reversão); itens de ordem no `note-menu.tsx`; rascunho no início
- [x] 2.2 Teste do CA-4 (componente): na grade, os itens na ordem certa, sem "Mover para frente" e "Tamanho"; pontas desabilitadas e à vista; a grade na ordem de `position` — falhou sem a mudança
- [x] 2.3 Teste do CA-5 (componente): "Mover para o início", "Subir" e "Descer" mudam a ordem dos `article` antes da resposta, `POST …/move { position }`, foco no ⋯, anúncio — falhou sem a mudança
- [x] 2.4 Teste do CA-6 (componente): "+ Novo recado" põe o rascunho como primeiro `article`; fechar com texto faz `POST` com `position: 0` — falhou sem a mudança
- [x] 2.5 Teste do CA-8 (componente): 400, 500 e rede no `move` devolvem a ordem e mostram o alerta; 404 busca a lista de novo — falhou sem a mudança

## 3. No navegador

- [x] 3.1 Jornada e2e (estende "Jornada: mural", 375 px): vê os recados em 2 colunas, sobe um recado pelo ⋯ e o põe no início, recarrega e a ordem continua; cria um recado e ele aparece no início (CA-1, CA-5, CA-6)
- [x] 3.2 Teste do CA-1 e do CA-3 (e2e, `layout-mural.spec.ts`, 375 px, API simulada): duas colunas (dois `x` distintos), cada recado com largura igual à altura, inclusive um salvo em 20x18; sem alça; botão abaixo do título com 44 px; texto da dica — falhou sem a mudança
- [x] 3.3 Teste do CA-7 (e2e): ⋯ do último recado: último item inteiro na janela e `elementFromPoint` no centro dele é o item; barra de edição na coluna da direita dentro da janela — falhou sem a mudança
- [x] 3.4 Teste do CA-9 (e2e): ⋯, cores, botões da barra e itens do menu com ao menos 44 px; `scrollWidth` da página igual à largura da janela — falhou sem a mudança
- [x] 3.5 `DESIGN.md`: Mural no celular (grade, ordem pelo ⋯, por que sem arrasto no toque)
