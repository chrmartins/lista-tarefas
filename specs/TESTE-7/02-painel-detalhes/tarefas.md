# Tarefas: painel de detalhes (leitura)

## Mapa
- Tocar: `apps/web/src/features/todos/todos-panel.tsx` (`renderTodoItem`, estado do painel aberto, `openDay`), novo componente `apps/web/src/features/todos/todo-details.tsx` (painel e links), `apps/web/src/features/todos/use-todos.ts` (`isTodo` aceita `description`), `apps/web/src/app/globals.css` (`.todo-item`, painel), `apps/web/src/features/todos/filter-store.tsx` só se precisar de um "tarefa a abrir" (ou estado local no painel)
- Exemplo: `renderTodoItem` e o selo de importância (`select[data-priority]`) em `todos-panel.tsx`; os links não existem ainda (criar função pura `linkify`, testável sozinha); `agenda-importancia.test.tsx` como modelo de teste de componente
- Testes atuais: `agenda-*.test.tsx`, `todos-*.test.tsx` (12 usos de `selector: 'li'` em `todos-ajustes` e `todos-estados-e-animacoes`); e2e: `jornada-agenda.spec.ts`, `acessibilidade.spec.ts` (CA-11 contraste, CA-12 ordem de Tab: o botão Detalhes entra antes do selo, atualizar a expectativa), `telas.spec.ts`
- Cuidado: o li é `display:flex`; o painel precisa de `flex-basis:100%` (ou `flex-wrap`); não quebrar `.todo-item.is-entering/is-exiting` nem a animação de reordenação (`itemRefs`); o painel aberto não pode ser re-montado ao reordenar; antes de mexer no web ler `apps/web/AGENTS.md`
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/features/todos/detalhes-leitura.test.tsx`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`
- Telas: `WEB_PORT=3100 API_PORT=3101 TELAS_DIR=<abs>/specs/TESTE-7/telas/02-painel-detalhes pnpm test:telas --grep "detalhes-"` (gerador não sobrescreve: pasta nova ou vazia)

## 1. Dados e estrutura

- [x] 1.1 `isTodo` aceita `description` opcional (string); outro tipo invalida a tarefa
- [x] 1.2 Função pura `linkify(texto)` que devolve trechos (texto e link) só para `http://` e `https://`, sem pontuação final no link, tudo mais como texto
- [x] 1.3 Componente do painel (leitura): região com nome "Detalhes de <título>", `tabindex=-1`, descrição com `white-space: pre-wrap`, "Sem descrição.", rodapé com data planejada, importância e "Criada em <data>"
- [x] 1.4 Em `renderTodoItem`: botão Detalhes antes do selo (nome acessível com ou sem "(com descrição)", `aria-expanded`, `aria-controls`, folha e seta `aria-hidden`), clique no próprio `<li>` (título) abre/fecha
- [x] 1.5 Estado do painel aberto (um por vez), foco no painel ao abrir e no botão ao fechar; na Semana, o botão chama `openDay` e deixa a tarefa marcada para abrir no Dia
- [x] 1.6 `globals.css`: botão com cores `#8791A6`/`#B99B7D` e hover/foco; painel `#262B3C` com linha fina, 12 px/1,55, rodapé 11 px fixo, `max-height` ~70vh com a descrição rolando; celular sem estouro

## 2. Testes

- [x] 2.1 Teste do CA-1: componente, Dia e Semana mostram `Detalhes de <título>` antes do selo e o sufixo "(com descrição)" só com descrição
- [x] 2.2 Teste do CA-3: componente, botão e clique no título abrem e fecham, `aria-expanded` e `aria-controls`; clique no checkbox, selo e botão não agem como clique no título; uma tarefa aberta por vez (CA-4)
- [x] 2.3 Teste do CA-5: componente, foco no painel ao abrir e no botão ao fechar; Enter e Espaço no botão
- [x] 2.4 Teste do CA-6: componente, quebras de linha preservadas, "Sem descrição.", HTML literal sem virar elemento
- [x] 2.5 Teste do CA-7: unitário de `linkify` e componente, só http(s), `target` e `rel`, pontuação final fora, `javascript:`/`mailto:`/`ftp:`/`data:`/sem esquema como texto
- [x] 2.6 Teste do CA-8: componente, rodapé com a data original em tarefa atrasada; mudar o selo e concluir atualizam o rodapé com o painel aberto
- [x] 2.7 Teste do CA-9: componente, Detalhes na Semana abre o Dia na data da tarefa, painel aberto e foco nele
- [x] 2.8 Teste do CA-11: em `acessibilidade.spec.ts`, razão de contraste do ícone (nos dois estados, linha e hover) e do texto do painel, foco visível; atualizar o CA-12 (ordem de Tab com o botão Detalhes antes do selo)
- [x] 2.9 Jornada e2e: em `jornada-agenda.spec.ts`, criar uma tarefa com descrição pela API (`page.request`, dados únicos), abrir o Dia, ver o nome "(com descrição)", abrir pelo botão, ver o link com `rel`, fechar e voltar o foco, abrir pelo título, ir à Semana, acionar Detalhes e cair no Dia com o painel aberto (CA-1, CA-3, CA-5, CA-7, CA-9)
- [x] 2.10 Telas: `telas.spec.ts`, estados `detalhes-fechado` (com dados, os dois estados do ícone), `detalhes-leitura` (descrição longa rolando, rodapé visível, links), `detalhes-sem-descricao`, desktop e celular, só escuro, com `page.route()` (CA-2, CA-10)
