## Mapa
- Tocar: `apps/web/src/app/app-shell.tsx` (+ `app-shell.test.tsx`), `app/mural/page.tsx` (novo), `app/globals.css` (tokens do papel e do mural), `domains/mural/**` (novo: `index.ts`, `mural.css`, `quadro/`, `recado/`, `dados/`, `lib/`, `tests/`), `domains/estrutura.test.ts`, `apps/e2e/tests/jornada-mural.spec.ts`, `layout-mural.spec.ts` e `acessibilidade-mural.spec.ts` (novos), `apps/e2e/tests/layout-navegacao.spec.ts`, `package.json` da raiz (`test:qa`), `DESIGN.md`.
- Exemplo: `domains/kanban/quadro/{kanban-board,kanban-header}.tsx` (estados e cabeçalho), `domains/kanban/dados/{kanban-api,use-board}.ts` (fetch validado, `RejectedError`, `useQuery` com `staleTime: Infinity`), `domains/kanban/index.ts` e `app/kanban/page.tsx`, `apps/e2e/tests/tema-claro.spec.ts` (função `razao` de contraste), protótipo `specs/TESTE-18/prototipo/mural.html` (CSS `.mural`, `.note`, `.note::before`).
- Testes atuais: `app/app-shell.test.tsx` CA-4 (`it.each` ganha a linha `/mural`), `layout-navegacao.spec.ts` (CA-6 e o laço de rotas do CA-13 ganham `/mural`), `domains/estrutura.test.ts` (fronteira entre domínios já vale para o mural), `app/css.test.ts`. Também criados: `quadro/use-largura-em-rem.ts` (largura do painel em rem).
- Focados: `pnpm --filter @lista-tarefas/web test`; `POSTGRES_PORT=5433 pnpm test:e2e jornada-mural layout-mural acessibilidade-mural layout-navegacao`.

## 1. Rota e menu

- [x] 1.1 Item "Mural" no `ITEMS` do `app-shell.tsx`; `app/mural/page.tsx`; `domains/mural/index.ts`
- [x] 1.2 Teste do CA-1 (componente): em `app-shell.test.tsx`, a linha `/mural` no `it.each` (só "Mural" com `aria-current`) e a ordem Tarefas, Kanban, Mural; `layout-navegacao.spec.ts` inclui `/mural` no laço do CA-13 — falhou sem a mudança

## 2. Dados e geometria

- [x] 2.1 `dados/mural-api.ts` (`fetchNotes` com validação do corpo, `LOAD_ERROR`, `RejectedError`) e `dados/use-mural.ts`
- [x] 2.2 `lib/geometria.ts`: rem → estilo, `x` exibido no mural estreito, altura do mural, rotação pelo `id`
- [x] 2.3 Teste do CA-5 e do CA-6 (unitário, `geometria.test.ts`): rotação entre −2 e 2 e estável para o mesmo `id`; `x` exibido encosta na borda e mantém o salvo quando cabe; altura mínima 40rem e crescimento até o recado mais baixo + 6rem — falhou sem a mudança

## 3. Tela

- [x] 3.1 Tokens no `globals.css` (`--color-note-*`, `--color-mural-dot` nos dois temas, `--shadow-note*`)
- [x] 3.2 `quadro/mural-board.tsx` (estados e painel) e `quadro/mural-header.tsx` (título e dica); `recado/note-card.tsx` (o `article`); `mural.css`
- [x] 3.3 Teste do CA-2, CA-3 e CA-4 (componente, `tests/mural-estados.test.tsx`): pendente mostra o status e nenhum `article`; 500, rede e corpo inválido mostram o alerta e "Tentar de novo" traz os recados; lista vazia mostra os dois textos — falhou sem a mudança
- [x] 3.4 Teste do CA-5 (componente, `tests/mural-recados.test.tsx`): `article` com o nome do texto, variáveis de posição e tamanho em rem, `data-color`, `z-index`; nenhum `fetch` além do `GET` (CA-6) — falhou sem a mudança
- [x] 3.5 Teste do CA-9 (unitário, `estrutura.test.ts`): arquivos de `domains/mural/` até 250 linhas; `mural.css` com o `@reference` na primeira linha e sem hex — falhou sem a mudança

## 4. No navegador

- [x] 4.1 Jornada e2e (`jornada-mural.spec.ts`, "Jornada: mural"): cria três recados de cores diferentes pela API com textos únicos, abre `/tarefas`, vai ao Mural pelo menu lateral, vê os recados nos lugares (caixas na ordem de `x`) e recarrega mantendo `/mural` e o item marcado (CA-1, CA-5)
- [x] 4.2 Teste do CA-6 e do CA-7 (e2e, `layout-mural.spec.ts`, API simulada com `page.route`): a 900 px um recado com `x` 90 fica inteiro dentro do painel; um recado com `y` 60 deixa o fundo do painel abaixo do fundo do recado; o recado de 280 caracteres mede 11x11rem (140,8 px) e o painel não ganha rolagem lateral — falhou sem a mudança
- [x] 4.3 Teste do CA-8 (e2e, `acessibilidade-mural.spec.ts`): nos dois temas, razão de título, dica e vazio contra o fundo real e do texto sobre cada uma das cinco cores (medir razão, nunca a cor exata) — falhou sem a mudança
- [x] 4.4 `test:qa` da raiz inclui `tests/jornada-mural.spec.ts`; `DESIGN.md` com a seção "Mural" (moldura, recado, exceção de cor) e o menu com três itens
