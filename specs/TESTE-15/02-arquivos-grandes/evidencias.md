# Evidências: Arquivos grandes (rodada de revisão 1)

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/web/src/domains/todos/tests/todos-race.test.tsx › "critério 1: a tarefa criada enquanto o GET carrega continua na lista depois do GET" | provado |
| CA-1 | integração | apps/web/src/domains/todos/tests/todos-race.test.tsx › "critério 3: Enter duplo antes da tela atualizar faz um único POST" | provado |
| CA-1 | integração | apps/web/src/domains/todos/tests/todos-race.test.tsx › "CA-4: reconcilia por id quando o POST começa durante o GET e confirma depois dele" | provado |
| CA-1 | integração | apps/web/src/domains/todos/tests/todos-cache.test.tsx › "CA-1: escrita confirmada atualiza os dois observadores do cache compartilhado" | provado |
| CA-1 | integração | apps/web/src/domains/todos/tests/todos-cache.test.tsx › "CA-9: GET do dia em voo + exclusão não ressuscita a tarefa quando o GET atrasado resolve" | provado |
| CA-1 | integração | apps/web/src/domains/todos/tests/desfazer-exclusao.test.tsx › "CA-9: restore com o GET do Mês em voo e atrasado não perde nem duplica a tarefa em Dia, Semana e atrasadas" | provado |
| CA-1 | integração | apps/web/src/domains/todos/tests/agenda-consulta.test.tsx › "CA-6: consulta o dia selecionado e ignora resposta antiga fora de ordem" | provado |
| CA-1 | integração | apps/web/src/domains/todos/tests/agenda-remanejar.test.tsx › "Semana: arrasta tarefa entre colunas, remove origem e projeção de atraso e ordena no destino" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" | provado |
| CA-2 | e2e | apps/e2e/tests/pagina-inicial.spec.ts › "a página inicial carrega e enxerga a api pelo rewrite" | provado |
| CA-3 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-3: todos-api.ts e todos-cache.ts não importam react, e todos-api.ts não importa o TanStack Query" | provado |
| CA-4 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-4: cada arquivo de dados/ tem até 250 linhas, sem isenção" | provado |
| CA-4 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-3: o painel e os detalhes são orquestradores pequenos e os demais arquivos ficam em até 250 linhas" | provado |

Notas:
- Refatoração conferida lado a lado com `git show 9df0987:.../use-todos.ts`: mesmas chaves devolvidas, mesma ordem de hooks (queries, depois mutations e estados), mesmas queryKeys, URLs, mensagens, tentativas e deps dos `useCallback`; `fetchTodos` e `applyDelete` são o corpo repetido extraído, sem mudar a semântica; `sessions` é um só `WeakMap` em `todos-cache.ts`.
- Testes antigos (race, cache, consulta, desfazer, remanejar, ajustes, componentes-ui, panel): diff contra a base mostra só caminhos de import (efeito da 01); nenhuma expectativa mudou. `estrutura.test.ts`: o limite de 250 só ficou mais estrito (use-todos.ts saiu da isenção); nenhum limite afrouxado.
- Limite do CA-3: a regex só enxerga `from '...'`; um `import('react')` dinâmico passaria. Não há nenhum hoje.
- Ninguém conferiu a aparência além da medição contra 9df0987 em `tarefas.md` (2568 elementos, 0 diferenças, 1280/375/320); nenhum CSS mudou. `use-todo-drag.ts` e `todos-panel.tsx` não foram divididos (decisão aprovada). Sem arquivos temporários; o worktree `.claude/worktrees/design-emil-c5247f` é anterior e não é da spec.

Veredito: APROVADO
