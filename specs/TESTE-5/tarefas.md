# Tarefas — layout da agenda em faixa de dias

## Mapa
- Tocar: apps/web/src/features/todos/todos-panel.tsx (estrutura, faixa, placeholder), apps/web/src/features/todos/use-todos.ts (GET da semana e POST/PATCH reconciliando a chave da semana), apps/web/src/app/page.tsx (cabeçalho), apps/web/src/app/globals.css (grid, larguras, 375 px); nova faixa em apps/web/src/features/todos/ (ex.: `day-strip.tsx`)
- Exemplo: a grade do Mês em todos-panel.tsx (`monthCells`, botões com `aria-label` de contagem e alta) e `weekRange`/`shiftDate` em filter-store.tsx
- Testes atuais na área: agenda-*.test.tsx, todos-*.test.tsx, api-status.test.tsx; e2e: jornada-agenda, jornada-tarefas, acessibilidade (CA-3 overflow, CA-11 contraste com `.todo-form label`, `.todo-filters button`, `.add-button`, `.todos-card`, `.todo-item`; CA-12 ordem de Tab, a atualizar), pagina-inicial, telas
- Cuidado: manter classes usadas pelos e2e (`.todos-card`, `.todo-form`, `.todo-filters`, `.add-button`, `.todo-item`, `.week-day`, `.month-day[data-today]`, `.todo-error`, `[data-status]`) e o título como texto direto do `<li>`; DOM na ordem visual (barra com filtros → faixa/navegação → campo → data → importância → Adicionar → lista), sem reordenar por CSS; antes de mexer no web ler `apps/web/AGENTS.md`
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/features/todos/agenda-faixa.test.tsx`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`
- Telas: `TELAS_DIR=<abs>/specs/TESTE-5/telas/antes pnpm test:telas` (pasta nova, o gerador não sobrescreve)

## 1. Base visual

- [x] 1.1 Telas antes: com a base intacta (nenhuma mudança de código ainda), gerar `specs/TESTE-5/telas/antes/` com `WEB_PORT=3100 API_PORT=3101 TELAS_DIR=<abs>/specs/TESTE-5/telas/antes pnpm test:telas` (pasta vazia/nova)

## 2. Faixa de dias

- [x] 2.1 Em use-todos.ts, expor a consulta da semana para a faixa (mesma chave `['todos', início, fim]` e mesmo `fetchTodosBody`), habilitada só na visão Dia com data, sem alterar `status` nem `todos` da lista; POST e PATCH atualizam também essa chave quando já em cache
- [x] 2.2 Criar o componente da faixa: 7 botões seg–dom com dia da semana, número, contagem e marca de alta (`aria-hidden` no visual, `aria-label` completo no botão), `aria-pressed` no dia aberto, `aria-current="date"` em hoje, sem contagem enquanto a semana não carrega ou falha
- [x] 2.3 Setas "Semana anterior"/"Próxima semana" (±7 dias) e reunir com "Hoje", "Dia anterior", "Próximo dia" e a `<time>` na nav "Navegação do dia", sem repetir nomes de botão; Dia anterior, Próximo dia, Semana anterior e Próxima semana só com ícone e o nome atual no `aria-label`; "Hoje" mantém o texto
- [x] 2.4 Clique no dia chama `setDate` mantendo a visão Dia e os filtros; faixa não renderiza em Semana nem Mês
- [x] 2.5 Placeholder do campo "O que você vai fazer na <dia>?" ("no" para sábado/domingo; sem data: "O que você vai fazer?")

## 3. Reorganização da tela

- [x] 3.1 page.tsx: cabeçalho compacto só com título e status; remover kicker, marca e títulos de seção
- [x] 3.2 todos-panel.tsx e globals.css: barra numa linha (views + mês/ano à esquerda, filtros + importância à direita) por grid, com o DOM já na ordem visual (filtros antes do campo; Adicionar depois de data e importância); rótulos "Nova tarefa", "Data planejada" e "Importância" só para leitor de tela; data e importância como botões pequenos; Adicionar à direita
- [x] 3.3 globals.css: largura até 94 rem (~1200 px com a raiz em 80%) em todas as visões (remover a regra `:has` de Semana/Mês), Semana em 7 colunas no desktop, Mês na largura toda, lista com selo de importância à direita
- [x] 3.4 globals.css: celular 375 px com barra em duas linhas, faixa com rolagem horizontal contida (`overflow-x:auto`, `min-width:0`) e campo/lista embaixo; temas e tokens inalterados

## 4. Testes

- [x] 4.1 Teste do CA-2 e CA-3: novo `agenda-faixa.test.tsx` com sete dias seg–dom (inclui virada de ano e dia aberto num domingo), contagens só por data planejada com filtros ativos e sem projeção de atrasadas, marca de alta só para pendente, contagem invariante a filtros
- [x] 4.2 Teste do CA-4 e CA-5: clique num dia abre o dia mantendo filtros, `aria-pressed`/`aria-current`, setas de semana e "Hoje"
- [x] 4.3 Teste do CA-6: sem faixa em Semana e Mês
- [x] 4.4 Teste do CA-7: GET da semana pendente ou com erro não bloqueia a lista nem mostra alerta; criar e concluir atualizam a contagem
- [x] 4.5 Teste do CA-8: placeholder por dia da semana (quinta, sábado) e nome acessível "Nova tarefa" (a ordem de Tab é provada na tarefa 4.8)
- [x] 4.6 Teste do CA-1: rodar a suíte existente (Vitest do web e e2e) sem mudar expectativas, exceto a ordem de Tab do CA-12 (4.8); ajuste só de preparo (mock de `fetch` para a GET da semana) fica registrado em "Decisões tomadas sem consulta"
- [x] 4.7 Jornada e2e: estender o único teste de `jornada-agenda.spec.ts` com passos "vê a faixa com sete dias e o dia aberto destacado" e "clica noutro dia da faixa e abre esse dia" (CA-2, CA-4), sem tocar nos passos atuais
- [x] 4.8 Teste do CA-8: atualizar a ordem de Tab em `acessibilidade.spec.ts › CA-12` para a ordem visual (filtros Todas, Pendentes, Concluídas, Filtrar importância, faixa, Nova tarefa, Data planejada, Importância, Adicionar, lista), mantendo as demais verificações (foco visível, Enter, Espaço, filtros); mudança intencional de layout autorizada pelo desenvolvedor, não afrouxamento do teste

## 5. Telas depois

- [x] 5.1 Telas: gerar `specs/TESTE-5/telas/depois/` com o mesmo gerador (`telas.spec.ts`, estados vazia, com tarefas, carregando e erro em Dia, Semana e Mês, claro/escuro, 375/1280), sem estado novo; escrever `specs/TESTE-5/telas/comparar.html` com cada par `antes/` × `depois/` lado a lado (CA-9, CA-10, CA-11)

## 6. Ajustes da aprovação visual

- [x] 6.1 Rótulos "Mês" e "Ano" em `sr-only`, seletor alinhado na barra
- [x] 6.2 Semana anterior/Próxima semana só com ícone e `aria-label` na visão Semana
- [x] 6.3 Tarefa concluída na coluna da Semana com checkbox e título na mesma linha
- [x] 6.4 Regerar `telas/depois/` e `comparar.html`

## 7. Ajuste de fontes (decisão do desenvolvedor)

- [x] 7.1 Pilha SF (`-apple-system … var(--font-inter) …`) em `--font-ui`, Inter por `next/font/google` em `layout.tsx`, títulos na mesma pilha e remoção da fonte com serifa
- [x] 7.2 Pesos acima de 600 trocados por 600 e `select` herdando a fonte
- [x] 7.3 Regerar `telas/depois/` e `comparar.html` (CA-11 visual)

## 8. Ajustes de layout (decisão do desenvolvedor)

- [x] 8.1 Seletor de mês/ano na ponta direita da barra, depois dos filtros; JSX na ordem visual; celular em duas linhas e visão Mês conferidos
- [x] 8.2 Teste do CA-8: ordem de Tab de `acessibilidade.spec.ts › CA-12` atualizada (filtros, importância, mês, ano, navegação); mudança intencional autorizada, demais verificações mantidas
- [x] 8.3 Raio de 6 px (campos, botões, pílulas de Dia/Semana/Mês e filtros, dias da faixa, tarefas) e 12 px no cartão pelos tokens `--radius-sm` e `--radius-lg`
- [x] 8.4 Regerar `telas/depois/` e `comparar.html` (CA-11 visual)

## 9. Últimos ajustes visuais (decisão do desenvolvedor)

- [x] 9.1 Mês e ano com a mesma altura dos botões e do filtro de importância da barra (desktop e celular)
- [x] 9.2 Celular: mês e ano na primeira linha ao lado de Dia/Semana/Mês, filtros e importância na segunda, sem overflow (`acessibilidade.spec.ts › CA-3` segue passando)
- [x] 9.3 Regerar `telas/depois/` (CA-10 visual)

## 10. Ajustes pós-verificação (decisão do desenvolvedor)

- [x] 10.1 Registrar a diferença de Tab só no celular (aceita) em "Decisões do desenvolvedor"
- [x] 10.2 Opção "Todas" do filtro de importância exibida como "Importância: todas" (valor `Todas` inalterado; nenhum teste dependia do texto)

## 11. Paleta escura única (decisão do desenvolvedor)

- [x] 11.1 `globals.css`: tokens da paleta escura, remoção do tema claro (`prefers-color-scheme`, tokens claros, gradiente), `color-scheme: dark`; superfícies, campos, destaque, selos, "atrasada desde" e foco pelos tokens (`--color-field`, `--color-on-primary`, `--color-placeholder`, `--color-surface-hover`)
- [x] 11.2 Borda #717A8D só nos controles (campos, botões inativos, filtros, setas, Hoje, dias da faixa e do mês), via token `--color-line` e componentes `button`, `input`, `select`, `card`; razão medida 3,0362 sobre #2B3042 e 3,5687 sobre #212433
- [x] 11.3 `acessibilidade.spec.ts` (CA-10, CA-11, CA-12) e `telas.spec.ts` só no escuro; CA-11 com os mesmos limiares e elementos
- [x] 11.4 Regerar `telas/depois/` (24 telas escuras) e `comparar.html` (antes-escuro × depois) (CA-11 visual)

## 12. Toques finais (decisão do desenvolvedor)

- [x] 12.1 Selo Alta da lista com ▲ (CSS, sem mudar valores nem nomes acessíveis); nenhum teste selecionava a opção pelo texto "Alta" (`selectOption('alta')` já é por valor); CA-11 segue passando
- [x] 12.2 Rótulo "Filtrar importância" só `sr-only` em todas as larguras; sem truncamento no celular
- [x] 12.3 Regerar `telas/depois/` (CA-9 a CA-11 visuais, já aprovados)
