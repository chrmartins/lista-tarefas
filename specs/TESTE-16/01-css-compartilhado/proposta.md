# Tirar o CSS compartilhado do todos.css

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904
Tipo: refatoração
Aprovação visual: não

## Contexto

O card TESTE-16 cria o domínio Kanban, que reaproveita o menu, o botão de ícone e os estados vazio, carregando e de erro. Hoje esse CSS mora em `domains/todos/todos.css` (2.140 linhas), e um domínio não pode importar o CSS de outro. Esta spec só muda onde o CSS fica; a agenda precisa continuar idêntica. Vem primeiro para o Kanban nascer sobre base pronta, e sozinha para que, se a agenda mudar, se saiba que foi aqui.

Divisão do card em 9 specs (ordem de dependência, cada uma com até ~12 critérios):

- 01 CSS compartilhado (refatoração, medida contra a base).
- 02 Layout e rotas (cabeçalho, barra lateral, gaveta, `/tarefas`, `/kanban`). **Primeira spec com tela: parada de aprovação visual.**
- 03 API: migração, contratos, quadro e raias.
- 04 API: cartões e movimentos.
- 05 Quadro na tela e criar raia. **Parada de aprovação visual.**
- 06 Cartões: diálogo de criar, editar e excluir.
- 07 Mover cartões pelo menu (Mover para…, Subir, Descer).
- 08 Editar raias (renomear, mover, apagar).
- 09 Arrastar cartões (mouse e toque).

## O que muda

- Saem do `todos.css` e vão para fora do domínio, sem mudar nenhuma declaração: `.menu`, `.menu-button`, `.menu-chevron`, `.menu-count`, `.menu-panel` (e os blocos `hover`, `pointer: coarse` e `prefers-reduced-motion` que falam deles); `.icon-button`; `.empty-state`, `.empty-art*`; `.loading-area`, `.loading-label`, `.skeleton-row` (e `i`, `b`) com `@keyframes skeleton-pulse`; `.load-error`, `.update-error`; o override `[data-status="unavailable"]` do indicador da API.
- `.menu*` vai para `components/menu-button.css`, importado por `components/menu-button.tsx` (começa com `@reference "tailwindcss/theme.css";`). O resto vai para o `app/globals.css` (ou para outro arquivo de `components/`, se a medição mostrar que é preciso para manter a cascata).
- O que ficar de fora e só a agenda usa (`.filtered-empty`, `.todo-skeleton`, `.view-switch`, `.add-button`) fica no `todos.css`.
- A ordem da cascata não muda: o que a agenda sobrescreve continua sobrescrevendo. A prova é a comparação medida contra a base.
- `AGENTS.md`, `DESIGN.md` e a skill `web-next` dizem onde fica o CSS compartilhado.

## Fora do escopo

- Qualquer mudança de aparência ou de comportamento da agenda.
- Componentes React novos para estado vazio ou carregando (o Kanban usa as classes).
- Criar `kanban.css` (spec 05).

## Critérios de aceite

- **CA-1** Dado o CSS reorganizado, quando roda o Vitest do web, então toda a suíte existente passa sem mudar expectativa nem nome de teste (só o preparo, se preciso)
- **CA-2** Dado o CSS reorganizado, quando rodam os Playwright existentes (`acessibilidade`, `alvos-de-toque`, `jornada-agenda`, `jornada-tarefas`, `layout-formularios`, `pagina-inicial`), então todos passam sem mudar expectativa
- **CA-3** Dado o código do web, quando se leem os CSS de `domains/`, então nenhum deles define os seletores compartilhados (`.menu*`, `.icon-button`, `.empty-state`, `.empty-art*`, `.loading-*`, `.skeleton-row`, `.load-error`, `.update-error`) e cada um existe em exatamente um arquivo fora de `domains/`
- **CA-4** Dado todo CSS fora de `domains/` que usa Tailwind (`components/*.css`), quando se lê o começo do arquivo, então ele começa com `@reference "tailwindcss/theme.css";` (acréscimo)
- **CA-5** Dada a agenda aberta no celular (375 px) e no desktop (1280 px), em Dia, Semana, Mês, menus abertos (mês e Filtros), vazio, carregando, erro, busca, detalhes e confirmação de exclusão, quando se mede contra a base do card, então nenhum elemento muda de tamanho ou posição acima de 1 px, nenhum estilo computado muda e o CSS gerado tem as mesmas regras (medido em `## Comparação com a base` do `tarefas.md`) (visual)

## Decisões do desenvolvedor

- Card: o que os dois domínios usarem sai do `todos.css` para o global ou para `components/`; a cascata não pode mudar; a agenda é medida contra a base do card e não pode mudar.
- Card: todo CSS de domínio começa com `@reference "tailwindcss/theme.css";`.
- Card dividido em várias specs ordenadas; parada de aprovação visual depois da primeira spec com tela (02) e de novo na do quadro (05).

## Decisões tomadas sem consulta

- Spec 01 sem parada de aprovação visual: a agenda não deve mudar, e quem prova isso é a comparação medida. A primeira parada é a 02, a primeira que muda a tela.
- `.menu*` com o componente (`components/menu-button.css`) e o resto no global: o `css.test.ts` CA-5 proíbe `.menu` no `globals.css`, e o resto não casa com a regex dele.
- Quatro das seis jornadas atuais usam `page.goto('/')`; elas continuam válidas na 02 por causa do redirecionamento de `/` para `/tarefas`.
- Em `css.test.ts` muda só o preparo: a variável `css` (soma dos arquivos medidos em CA-4 hex e peso) passa a incluir os CSS novos; a contagem `BASE_LOOSE_HEX` e as expectativas ficam.
- `.load-error`/`.update-error` foram para `components/estado-de-erro.css` (importado por `ui/alert.tsx`), não para o `globals.css`: no `globals.css` eles vêm antes do `.todo-error` (mesma especificidade, `margin`) e perdiam a disputa que antes ganhavam (3,2 px a menos nos erros), achado na medição.
- O `[data-status]` de `padding-inline: 0` foi para o `globals.css` junto do override `unavailable`, para a ordem entre os dois não mudar.
- Em `css.test.ts` também entrou a soma de `components/*.css`; o teste de `@reference` de `components/` é um teste novo (CA-4), o de `domains/` ficou como estava.
