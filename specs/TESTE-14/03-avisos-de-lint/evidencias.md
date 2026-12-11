# Evidências: Zerar os avisos no-base-to-string dos testes

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-2 | componente | apps/web/src/features/todos/agenda-criacao.test.tsx › "CA-2: cria com a data aberta ou outra data e importância escolhida, recusando data vazia" | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-criacao.test.tsx › "CA-8: envia a data local selecionada mesmo diferente do dia aberto" | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-criacao.test.tsx › "CA-2: permite escolher importância baixa e envia baixa no POST" | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-semana.test.tsx › "CA-3: projeta somente pendências na semana atual e preserva a coluna de origem" | provado |

Notas:
- CA-2: `pnpm --filter @lista-tarefas/web test agenda-criacao agenda-semana` rodado agora: 2 arquivos, 13 testes passam. Diff contra a base: nomes e asserções iguais; só mudou o preparo (`postedBody` tipado, que lança erro claro se o corpo não for texto; `fetchMockUrlCalls` trata `string`, `URL` e `Request`). Nada mudou desde a rodada 1.
- Conferência (não é critério), feita agora: `TURBO_FORCE=true pnpm lint` sem cache: web, api e e2e com 0 avisos e 0 erros. `.oxlintrc.json` sem diff contra a base. Nenhum `oxlint-disable` em `apps/` e `packages/`.
- Sem tela: nada a medir em aparência. Specs 01 e 02 não foram julgadas aqui.

Veredito: APROVADO
