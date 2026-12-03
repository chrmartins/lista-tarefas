# Tarefas — agenda semanal

## Mapa
- Tocar: apps/web/src/features/todos/{filter-store.tsx,use-todos.ts,todos-panel.tsx}, apps/web/src/app/globals.css
- Exemplo: projeção de atrasadas no Dia (`includeOverdue`, `isCurrentPeriod` em use-todos.ts) e `weekRange` em filter-store.tsx
- Testes atuais: agenda-semana.test.tsx, agenda-atrasadas.test.tsx, agenda-navegacao.test.tsx, agenda-consulta.test.tsx
- Focados: pnpm --filter @lista-tarefas/web exec vitest run src/features/todos/agenda-semana.test.tsx
- Jornada: apps/e2e/tests/jornada-agenda.spec.ts (um único teste, estender com test.step); telas: apps/e2e/tests/telas.spec.ts
- E2E: WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e (via Turbo, nunca Playwright direto)
- Estado: a Semana já tem código e 9 testes de componente verdes na árvore de trabalho; falta conferir cada CA, a jornada e as telas.

## 1. Visão semanal

- [x] 1.1 Adicionar a alternância Dia/Semana no estado de visualização Zustand e implementar semana de segunda a domingo com data e navegação anterior/próxima e Esta semana.
- [x] 1.2 Buscar o intervalo inclusivo dos sete dias e agrupar por data original; quando a semana contém hoje, consultar também GET sem intervalo, incluindo datas anteriores à semana, para compor as atrasadas.
- [x] 1.3 Aplicar filtros combinados de status e importância e ordenação por importância/ordem de criação em cada dia.
- [x] 1.4 Integrar a regra de `03-atrasadas-no-dia`: duplicar visualmente atrasadas pendentes apenas na coluna de hoje da semana atual, com marcador e sem mutação dos dados.

## 2. Regressões e telas

- [x] 2.1 Teste do CA-1: teste de componente cobre o intervalo exato de segunda a domingo, navegação e transições de mês/ano; a jornada cobre a abertura e navegação principal da Semana.
- [x] 2.2 Teste do CA-2: teste de componente cobre filtros combinados, resultado sem correspondências e ordenação dentro de cada dia.
- [x] 2.3 Teste do CA-3: teste de componente cobre projeção na coluna de hoje, origem dentro/fora do intervalo e semana sem hoje, que não deve projetar atrasadas.
- [x] 2.4 Teste do CA-4 e CA-5: teste de componente cobre conclusão confirmada/falha com origem dentro/fora da semana, carregamento/falha de qualquer consulta sem lista parcial e respostas fora de ordem entre semanas.
- [x] 2.5 Teste do CA-7: teste de componente com relógio controlado mantém Semana aberta na virada da meia-noite, verifica nova projeção no dia atual e avanço da semana só quando a semana anterior era a atual (inclusive domingo/segunda), preservando datas originais e períodos escolhidos manualmente.
- [x] 2.6 Jornada e2e: estender o único teste em `apps/e2e/tests/jornada-agenda.spec.ts` com passos para abrir/navegar na Semana e verificar a tarefa atrasada na semana atual (CA-1, CA-3); preservar a jornada e os nomes dos testes preexistentes.
- [x] 2.7 Telas: acrescentar no máximo quatro estados da agenda — semana vazia, com dados incluindo atrasadas em hoje, carregando e erro — em `apps/e2e/tests/telas.spec.ts` (CA-6), cada um em claro/escuro e 375×812/1280×800, preservando nomes e testes de telas preexistentes.
- [x] 2.8 Rodar testes focados da feature e a jornada e2e com `WEB_PORT=3100 API_PORT=3101`; não incluir a verificação completa.
