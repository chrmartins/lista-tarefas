# Tarefas — calendário mensal e seletor de mês/ano

## Mapa
- Tocar: apps/web/src/features/todos/{filter-store.tsx,use-todos.ts,todos-panel.tsx}, apps/web/src/app/globals.css; novo seletor mês/ano e grade mensal em apps/web/src/features/todos/
- Exemplo: visão Semana (`view`, `weekRange`, consulta por intervalo em use-todos.ts) e navegação em todos-panel.tsx
- Testes atuais: agenda-semana.test.tsx, agenda-navegacao.test.tsx, agenda-filtros.test.tsx, agenda-importancia.test.tsx
- Focados: pnpm --filter @lista-tarefas/web exec vitest run src/features/todos/<novo>.test.tsx
- Jornada: apps/e2e/tests/jornada-agenda.spec.ts (um único teste, estender com test.step); telas: apps/e2e/tests/telas.spec.ts
- E2E: WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e (via Turbo)
- Mês ignora filtros e não projeta atrasadas; filtros vivem no Zustand (filter-store.tsx) e devem sobreviver à ida Mês → Dia.

## 1. Calendário e período

- [x] 1.1 Implementar a visão Mês e navegação mês anterior/próximo, consultando o intervalo de datas do mês aberto.
- [x] 1.2 Exibir por dia total e concluídas a partir da data planejada gravada, sem filtros nem duplicação de atrasadas projetadas.
- [x] 1.3 Exibir indicador acessível para dia com tarefa alta pendente, sem depender somente da cor.
- [x] 1.4 Implementar seletor de mês/ano reutilizável e presente em Dia, Semana e Mês; selecionar qualquer período abre Mês daquele período.
- [x] 1.5 Implementar seleção de dia que abre Dia na data escolhida e preserva os filtros selecionados.

## 2. Testes e aprovação visual

- [x] 2.1 Teste do CA-1: teste de componente seleciona anos remotos (1999 e 2101) em Dia, Semana e Mês e prova que o seletor abre o mês/ano exatos sem limitar ou ajustar o valor.
- [x] 2.2 Teste do CA-2 e CA-3: testes de componente com filtros ativos provam que contagens total/concluída e indicador de alta pendente usam todas as tarefas da data planejada e permanecem invariantes à mudança dos filtros; atrasadas projetadas não contam em hoje.
- [x] 2.3 Teste do CA-4: teste de componente seleciona um dia do mês, abre Dia na data escolhida e preserva os filtros já selecionados.
- [x] 2.4 Teste do CA-5: teste de componente cobre mês vazio, carregando, falha e resposta antiga após navegação para outro período.
- [x] 2.5 Jornada e2e: estender o único teste em `apps/e2e/tests/jornada-agenda.spec.ts` com passos para abrir Mês, selecionar um dia e confirmar abertura de Dia; usar um período normal no caminho feliz, deixando anos remotos, contagens com filtros e preservação de filtros aos testes de componente (CA-1, CA-4). Preservar a jornada e os nomes dos testes preexistentes.
- [x] 2.6 Telas: acrescentar no máximo quatro estados da agenda — mês vazio, com dados incluindo totais/concluídas e indicador de alta, carregando e erro — em `apps/e2e/tests/telas.spec.ts` (CA-6), cada um em claro/escuro e 375×812/1280×800, preservando nomes e testes de telas preexistentes.
- [x] 2.7 Rodar testes focados da feature e a jornada e2e com `WEB_PORT=3100 API_PORT=3101`; não incluir build, lint, typecheck ou suíte completa.
