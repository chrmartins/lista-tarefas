# Remover do globals.css o estilo que os componentes passaram a cobrir

Card: TESTE-12
Base: f5d189e2a51add09f53e74da3c316d54b94fb7c3
Tipo: refatoração
Aprovação visual: não

## Contexto

`apps/web/src/app/globals.css` tem 2.417 linhas (base `f5d189e`, já com o CSS do arrasto) e várias regras duplicam o que agora vem das utilidades dos componentes da spec 02 (botões `.add-button`, `.todo-details-button`, `.todo-row-delete`, `.todo-notice-action`, `.todo-edit-button`, `.icon-button`, `.today-button`, `.menu-button`; campos `.search-input`, `.todo-edit-field input`; `.todo-discard`; `.todo-notice`). Como o CSS não está em camada, enquanto elas existem vencem as utilidades; remover as regras cobertas deixa o componente como única fonte do estilo.

## O que muda

- Remove de `globals.css` só as regras (e os trechos de `@media`) de seletores que os componentes cobrem, uma a uma, conferindo que a mesma declaração está na utilidade do componente.
- Fica no CSS: tokens de `:root`, `@theme`, reset, layout da barra/grade/lista, faixa de dias, calendário, esqueleto, ilustração vazia, animações e `@media (prefers-reduced-motion)`, estilos de foco e toque globais. Classes que só servem de gancho dos testes ficam no TSX, mesmo sem regra.
- **CSS do arrasto fica, por inteiro**, mesmo que a classe ou o atributo só apareça no DOM durante o gesto: `body[data-todo-dragging]` (e `*`), `.todo-item[data-draggable]`, `.todo-item[data-dragging]` (e `> *`), `.todo-drag-chip*` (`-body`, `-title-row`, `-high`, `-title`, `-target`, `[data-phase]`, `[data-has-target]`), `@keyframes drag-chip-lift`, `[data-drop-target]`/`[data-drop-over]` de `.day-strip-day`, `.day-navigation .day-strip-day` e `.week-day`, e os trechos de `@media (prefers-reduced-motion)` que os citam (hoje ~linhas 2254-2417).
- Atualiza o `DESIGN.md` (lista de componentes `ui/` e a nota dos hex soltos) e remove seletores mortos.

## Fora do escopo

- Remover ou reescrever o CSS do arrasto (acima), mexer em `use-todo-drag.ts`. Novos componentes, mudança de aparência, tokens ou nomes de classe usados pelos testes.
- Reescrever layout (grid da linha, barra, mês) em utilidades.

## Critérios de aceite

- **CA-1** Dado o Vitest do web, quando roda sem o estilo removido, então todos os testes atuais passam sem mudar nenhuma expectativa.
- **CA-2** Dado o build compilado, quando roda o Playwright, então `acessibilidade`, `jornada-tarefas`, `jornada-agenda` e `pagina-inicial` passam sem mudar nenhuma expectativa (contraste, foco, Tab, overflow em largura estreita e movimento reduzido medidos em navegador real).
- **CA-3** Dado o `globals.css` depois da limpeza, quando se examina o arquivo, então nenhum seletor de classe removido ainda aparece em `src/**/*.tsx` como estilo esperado (classes que só servem de gancho de teste podem continuar no TSX sem regra) e **todos os seletores do arrasto da lista protegida continuam em `globals.css`**: o teste checa o código-fonte, não o DOM renderizado, que só tem esses atributos/classes durante o gesto — para cada seletor da lista explícita confere que (a) o trecho existe em `globals.css` e (b) o gancho aparece no código-fonte do jeito que o TS/TSX o escreve, que nem sempre é o texto do CSS: `body[data-todo-dragging` no CSS ↔ `todoDragging` (`document.body.dataset.todoDragging`, em `use-todo-drag.ts`); `[data-draggable` e `[data-dragging` ↔ `data-draggable`/`data-dragging` em `todo-item.tsx`; `[data-drop-target`/`[data-drop-over` ↔ os mesmos textos em `day-strip.tsx` e `week-grid.tsx`; `.todo-drag-chip` ↔ `todo-drag-chip` em `todo-drag-chip.tsx`; `[data-phase`/`[data-has-target` ↔ `data-phase`/`data-has-target` em `todo-drag-chip.tsx` (acréscimo)
- **CA-4** Dado `globals.css`, quando se procura por hex soltos e pesos acima de 600, então a quantidade de hex fora de `:root` não passa da base (contada em `f5d189e`; os soltos que `DESIGN.md` lista como pendentes) e nenhum `font-weight` é maior que 600 (acréscimo)
- **CA-5** Dado Dia, Semana e Mês no localhost, quando o desenvolvedor compara com a base, então a aparência é a mesma (visual)

## Decisões do desenvolvedor

- Remover do `globals.css` o estilo que os componentes passarem a cobrir; suíte atual passa sem mudar (card).
- `data-todo-dragging` não existe como texto no TS/TSX (o código usa `document.body.dataset.todoDragging`, `use-todo-drag.ts`): o teste procura `todoDragging` em `use-todo-drag.ts` e `body[data-todo-dragging` no `globals.css`; `use-todo-drag.ts` não muda (pedido do desenvolvedor).

- Ajuste depois da entrega: a conferência de número de linhas sai do `css.test.ts` (faria um card futuro falhar só por acrescentar CSS); a redução de linhas (2.417 para 2.335) é só um fato registrado em `evidencias.md` pelo revisor, não critério.
- Ajuste depois da entrega: a prova de aparência "antes/depois" comparou com o estado intermediário (depois da spec 02), e o desenvolvedor achou regressão visual contra a base. A comparação deve ser refeita contra `f5d189e` (tarefa 4.2); o CA-5 segue sendo conferido por ele no localhost.

## Decisões tomadas sem consulta

- Seletor de arrasto conta como usado mesmo sem aparecer no DOM renderizado: o teste usa lista explícita e confere no código-fonte (o desenvolvedor pediu).
- Só é removida regra cuja declaração tem equivalente comprovado na utilidade do componente; na dúvida a regra fica e vai para "Dívidas encontradas".
- Sem `telas/antes`/`depois` (o desenvolvedor não pediu); CA-5 é conferido no localhost.
- CA-3 e CA-4 são provados por um teste novo de arquivo (`css.test.ts`, lê `globals.css`, o TSX e `use-todo-drag.ts` com `node:fs`), pois só o CSS removido é novo.
- Removido de `globals.css` só declaração com valor idêntico ao da utilidade do componente, comprovado por despejo do estilo computado antes/depois (0 diferenças) entre o estado anterior à limpeza e o atual; atenção: isso compara só a spec 03 com o estado intermediário depois da spec 02, não com a base do card `f5d189e`, e por isso não pega regressão que veio da spec 02 (ver o ajuste no grupo 4 de `tarefas.md`): `.todo-details-button` e `.todo-row-delete` (display, alinhamento, borda, raio, fundo, cursor, caixa), `.todo-notice-action` e `.menu-button` (borda, raio, fundo, cor, cursor, display), `.icon-button` (peso, cursor), `.todo-error` (raio), `.search-input` (largura, raio, cor, fonte), campos do painel (caixa, largura, raio, cor), campos da criação/filtro/selo (fonte, cor, fundo, borda, raio), botões do painel (raio, cor, fundo, cursor, e cor/fundo do Salvar). Saíram também a classe morta `.todo-delete-button` (nenhum TSX a usa) e `#7b8498`/`#b99b7d` repetidos no botão Detalhes (agora token); `.day-strip-row` duplicada foi mesclada.
- `.todo-details-button` mantém `min-width/min-height: 24px` no CSS (iguais ao `size="icon"`): a regra vem depois do bloco `pointer: coarse` (32 px, que o `DESIGN.md` promete) e o vence; tirá-la mudaria o botão no toque. Registrado em Dívidas.
- Regras que ficaram porque a utilidade difere (padding, fonte, cor, foco, hover, `:active`, transições, layout): na dúvida, não se removeu.
- Os selos e botões do arrasto, `body[data-todo-dragging]` e demais CSS do arrasto ficam byte a byte como na base.

