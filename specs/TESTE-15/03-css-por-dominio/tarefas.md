## Mapa
- Tocar: `apps/web/src/app/globals.css` (cortar da linha 196 em diante), `apps/web/src/domains/todos/todos.css` (novo), `apps/web/src/app/layout.tsx`, `apps/web/src/app/css.test.ts`, `DESIGN.md` (onde ficam os tokens e o CSS), skill `web-next` (nota de ordem: regras de toque depois das bases dentro do `todos.css`; e o CSS de domínio é importado pelo próprio domínio, com `globals.css` antes de `./providers` no `layout.tsx`), `AGENTS.md` (convenção de CSS).
- Exemplo: comparação com a base do `specs/TESTE-12/03-limpar-css` (despejo de `getComputedStyle` antes/depois em spec Playwright temporária) e `specs/TESTE-13`/`TESTE-14` (alvos de toque); `apps/e2e/tests/alvos-de-toque.spec.ts` já prova a ordem do bloco de toque.
- Testes atuais: `apps/web/src/app/css.test.ts`; e2e `acessibilidade`, `alvos-de-toque`, `layout-formularios`.
- Cuidado: hoje `layout.tsx` importa `./providers` antes de `./globals.css` e `providers` importa o domínio; o `todos.css` importado pelo domínio entraria antes do global. Por isso `./globals.css` passa para antes de `./providers`; `app/` não importa o `todos.css`. Next ordena pelo import e muda em dev; confira no `next build`. Seletores do arrasto: `body[data-todo-dragging`, `.todo-item[data-draggable|data-dragging`, `[data-drop-target|over]`, `.todo-drag-chip*`.
- Focados: `pnpm --filter @lista-tarefas/web test -- css`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Dividir

- [x] 1.1 Antes de mexer: com `git worktree add /tmp/sdd-base 9df0987be85f2dcf681e4b234494238a62a57773`, instalar, compilar e subir a base em portas alternativas (web 3100/API 3101 e outra dupla para a entrega) — o worktree serve à tarefa 3.3
- [x] 1.2 Criar `domains/todos/todos.css` com as linhas 196-2334 do `globals.css` copiadas em bloco, na mesma ordem; remover essas linhas do `globals.css`; conferir com `diff` que a concatenação `globals.css + todos.css` é idêntica ao `globals.css` da base
- [x] 1.3 `layout.tsx`: `import './globals.css'` antes de `import { Providers } from './providers'`; o domínio importa o seu `todos.css` (relativo, no componente raiz do domínio ou no `index.ts`); `app/` não importa o `todos.css`
- [x] 1.4 `app/css.test.ts`: ler `globals.css` + `todos.css`; `DRAG_HOOKS` com `css` apontando para o `todos.css`; `BASE_LOOSE_HEX` e `font-weight` valem para a soma; mesmos seletores e expectativas
- [x] 1.5 Atualizar `DESIGN.md` (tokens em `globals.css`, regras das tarefas em `todos.css`), a skill `web-next` e o `AGENTS.md` com a convenção de CSS (global só tokens/base/compartilhado; CSS de domínio em `domains/<d>/<d>.css`, importado pelo próprio domínio, com `globals.css` antes de `./providers` no `layout.tsx`; bloco de toque depois das bases)

## 2. Testes

- [x] 2.1 Teste do CA-1: o Vitest do web inteiro; `css.test.ts` só com o caminho ajustado — suíte antiga reaproveitada; não se aplica "falhou sem a mudança"
- [x] 2.2 Teste do CA-2: Playwright (`acessibilidade`, `alvos-de-toque`, `layout-formularios`, `jornada-agenda`, `jornada-tarefas`, `pagina-inicial`) sem mudança — suíte antiga reaproveitada; não se aplica "falhou sem a mudança"
- [x] 2.3 Teste do CA-3: em `css.test.ts`, seletor removido e ganchos do arrasto no `todos.css` e no código — falhou sem a mudança (tirar um gancho do `todos.css` quebra o teste)
- [x] 2.4 Teste do CA-4: no mesmo arquivo, hex somados ≤ 8 e `font-weight` ≤ 600 nos dois arquivos — falhou sem a mudança (um hex solto e um `font-weight: 700` no `todos.css`)
- [x] 2.5 Teste do CA-5: `globals.css` sem seletor de tarefa e `layout.tsx` importa `./globals.css` antes de `./providers` e de qualquer domínio — falhou sem a mudança (voltar a ordem antiga ou deixar uma regra `.todo-item` no global)

## 3. Comparação com a base (CA-6)

- [x] 3.1 Escrever, fora do repositório, o script Playwright (`getComputedStyle` + `boundingBox`, mesmo mock de `/api/todos`) para: Dia (com tarefas, atrasada, concluída, vazia, carregando, erro), Semana, Mês, menus (Mês/ano e Filtros), Detalhes aberto, edição, confirmação de exclusão, descarte, aviso de desfazer, busca com resultados, formulário de nova tarefa, arrasto em curso (ficha e alvo)
- [x] 3.2 Rodar em mouse (1280 px, `hover: hover`, ponteiro fino) e em toque (375 e 320 px, `hasTouch`, `pointer: coarse`) contra a base e contra a entrega, ambas no `next build`
- [x] 3.3 Corrigir qualquer diferença acima de 1 px ou de estilo (cor, fundo, borda, raio, peso, fonte) que o card não pediu; diferença de layout ganha teste e2e que falha sem a correção
- [x] 3.4 Registrar o resultado em `## Comparação com a base` abaixo e remover o worktree e os servidores que subiu (`git worktree remove --force /tmp/sdd-base`)

## 4. Ajuste: CSS de domínio sem as alternativas do Tailwind

- [x] 4.1 Teste do CA-7 em `apps/web/src/app/css.test.ts`: todo CSS de domínio (`domains/*/*.css`) começa com `@reference "tailwindcss/theme.css";`; ver o teste falhar sem a linha — falhou sem a mudança
- [x] 4.2 Pôr `@reference "tailwindcss/theme.css";` como primeira linha de `apps/web/src/domains/todos/todos.css`; fora essa linha, `globals.css` + `todos.css` continua idêntico à base (`diff`)
- [x] 4.3 Refazer a comparação com a base pelo CSS gerado: base `9df0987` e entrega no `next build`; juntar o `cssText` de todas as regras de `document.styleSheets` nas duas versões e comparar as listas. Aceitas só a separação em dois arquivos e o Tailwind juntar declarações do mesmo seletor; nenhuma alternativa `@supports` pode faltar (as 8 listadas na proposta). Script fora do repositório; registrar em `## Comparação com a base`; remover worktree e servidores
- [x] 4.4 Atualizar a convenção (CSS de domínio começa com `@reference "tailwindcss/theme.css";`, senão o Tailwind não o processa e as alternativas somem) no `AGENTS.md`, na skill `web-next` e no `DESIGN.md` (onde fala do CSS por domínio)
- [x] 4.5 Rodar de novo lint, tipos, Vitest do web e e2e (`WEB_PORT=3100 API_PORT=3101`); atualizar `evidencias.md` (CA-7 e CA-6) e `specs/TESTE-15/pr.md`

## Comparação com a base
- Base: 9df0987; larguras: 1280 (mouse), 375 e 320 (toque, `hasTouch`, `pointer: coarse`); ambas no `next build`/`next start`, mesmo mock de `/api/*`, relógio fixo, todas as propriedades computadas e a caixa de cada elemento visível. Estados: Dia (com tarefas, atrasada, concluída, título longo), Dia vazio, carregando (esqueleto), erro de carga, Semana, Mês, menus Mês/ano e Filtros, Detalhes (normal e título longo), edição, descarte, confirmação de exclusão (linha e com o painel aberto), aviso de desfazer, busca com resultados, nova tarefa (erro de validação), arrasto em curso (só mouse), hover e pressionado de 8 botões (só mouse), e uma passada com movimento ligado (animação/transição). Nos estados alcançados: 0 diferenças; o controle (uma regra `.todo-item{padding-top:5px}` injetada de propósito) foi detectado (49 caixas e 8 estilos), então a medição enxerga diferença.
- Diferenças de tamanho ou posição: nenhuma (tolerância 0,01 px; inclui Detalhes 32 px e botões do painel 36 px no toque, 24 px no mouse).
- Diferenças de estilo: nenhuma. Ordem no build conferida: o HTML liga o chunk do `globals.css` antes do chunk do `todos.css`.
- Não medido: "nova tarefa preenchida" (o script falhou igual nas duas versões ao escolher a importância); `Excluir` dentro do painel não existe como botão próprio (a confirmação do painel abre pelo Excluir da linha, medida).
- Pelo CSS gerado (ajuste, CA-7): base `9df0987` e entrega no `next build`/`next start`, mesmo mock de `/api/*`; junto o `cssText` de todas as regras de `document.styleSheets` (recursivo em `@supports`/`@media`), uma tripla contexto+seletor+propriedade+valor por declaração. Entrega com a linha `@reference`: 3056 triplas contra 3056 da base, 0 diferenças nos dois sentidos (as 69 triplas em `@supports` batem; os 8 seletores têm a alternativa: `.todo-error`, hover do checkbox, `.skeleton-row i` e `b`, `button.todo-confirm-delete`, `.todo-list > .todo-item + .todo-item`, `.search-results > li + li`, `.todo-item[data-dragging="true"]`). Controle: a entrega sem a linha tem 3011 triplas, 48 só na base (as `@supports`, 24 contra 69) e 3 só na entrega (as 3 regras sem alternativa), então o método enxerga a falta. Dois arquivos em vez de um e declarações juntadas pelo Tailwind não geram diferença na comparação por declaração.
