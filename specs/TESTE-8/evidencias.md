# Evidências — persistir as tarefas num PostgreSQL com Prisma

Rodada de revisão: 1. Tipo: refatoração. Sem telas (nenhum critério visual).

Conferência da refatoração: `git diff 3ba8522` nos testes antigos mostra só preparo.
`todos.e2e-spec.ts` ganhou apenas `resetTodos()` no `beforeEach`; `health.e2e-spec.ts` não mudou;
`todos.service.spec.ts` e `health.controller.spec.ts` ganharam `PrismaService` real, `await`,
`rejects.toThrow`/`resolves.toEqual`, com as mesmas expectativas; tudo isso está em
"Decisões tomadas sem consulta". Os testes de `apps/e2e/tests/` e do web não aparecem no diff.
A única mudança de regra é o `refine` de NUL em `packages/contracts/src/todo.ts`, com teste.

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/todos.e2e-spec.ts › "CA-3: lista tudo ou somente datas dentro do intervalo inclusivo e preserva dados em erros" (e "com a api recém-iniciada retorna 200 e []", "lista as tarefas na ordem de criação", "CA-2: cria com data explícita ou fallback UTC e prioridade padrão ou informada", "cria a tarefa com title aparado, done false e createdAt em ISO", "CA-5: rejeita datas inválidas sem mutação nem consumo de id e aceita omissão", "CA-8: rejeita data omitida sem alterar tarefas nem consumir id", "um POST inválido não consome o id: a próxima tarefa criada recebe o id 1", "CA-2: POST inválido preserva tarefas preexistentes e não consome id") | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-1: conclui uma tarefa pendente e o GET posterior mantém a conclusão", "CA-2: reabre uma tarefa concluída e o GET posterior mantém o estado pendente", "CA-3: rejeita done ausente ou não booleano sem alterar o estado", "CA-4: rejeita identificadores inválidos ou não positivos sem alterar tarefas", "CA-5: retorna 404 para identificador positivo inexistente sem alterar tarefas", "CA-2: PATCH prioriza id inválido, depois corpo inválido e por último id inexistente", "CA-4: altera prioridade e conclusão isoladamente e não sofre mutações em falhas" | provado |
| CA-3 | integração | apps/api/test/todos.e2e-spec.ts › "CA-1: POST guarda a descrição aparada e omite a chave quando vazia ou ausente", "CA-1: POST recusa 50.001 caracteres e não texto com 400, sem consumir id nem criar tarefa", "CA-2: PATCH aplica um campo ou os quatro e o GET confere", "CA-2: PATCH segue as regras da criação para título, data e prioridade", "CA-3: PATCH com descrição vazia ou só espaços remove a chave; com texto substitui", "CA-4: PATCH inválido devolve 400 com a mensagem do campo e não altera nada", "CA-5: PATCH { done } sozinho alterna a conclusão e { done, title } é recusado" | provado |
| CA-4 | unitário | apps/api/src/todos/todos.service.spec.ts › "CA-4: update com campo inválido não altera os campos válidos do mesmo corpo" (e demais `it` do arquivo); apps/api/src/health/health.controller.spec.ts › "retorna status ok"; apps/api/test/health.e2e-spec.ts › "retorna 200 com { status: \"ok\" }" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-agenda.spec.ts, jornada-tarefas.spec.ts, acessibilidade.spec.ts, pagina-inicial.spec.ts e testes de componente do web, todos sem alteração no `git diff` (Playwright 9 e web 137 passaram, informado pelo implementador) | provado |
| CA-6 | integração | apps/api/test/persistencia.e2e-spec.ts › "CA-6: a tarefa sobrevive a uma nova instância do app e a próxima recebe o id seguinte" | provado |
| CA-7 | integração | apps/api/test/banco-indisponivel.e2e-spec.ts › "CA-7: GET, POST e PATCH dão 503, o app segue atendendo e entrada inválida continua 400" | provado |
| CA-8 | integração | apps/api/test/banco-indisponivel.e2e-spec.ts › "CA-8: /api/health dá 503 com status error e database unavailable" e "CA-8: com o banco no ar, /api/health continua 200 { status: \"ok\" }" | provado |
| CA-9 | integração | apps/api/test/persistencia.e2e-spec.ts › "CA-9: com o processo em %s, plannedDate volta igual, o filtro é inclusivo e createdAt é ISO UTC" (it.each America/Los_Angeles e Pacific/Kiritimati) | provado |
| CA-10 | integração | apps/api/test/persistencia.e2e-spec.ts › "CA-10: id acima do inteiro do banco dá 404 Tarefa não encontrada" e "CA-10: NUL no título ou na descrição dá 400 com a mensagem do campo, em POST e PATCH"; packages/contracts/src/todo.test.ts › "CA-10: título e descrição recusam o caractere NUL na criação e na edição" | provado |
| CA-11 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-11: cria a tabela com índice em plannedDate, padrões corretos e title de até 200 caracteres" e "CA-11: prisma migrate diff entre as migrações e o schema.prisma não mostra diferença" | provado |
| CA-12 | integração | apps/api/test/banco-indisponivel.e2e-spec.ts › "CA-12: sem DATABASE_URL a inicialização falha com \"DATABASE_URL não definida\"" | provado |

## Conferências especiais pedidas

- Segurança: `DATABASE_URL` só por ambiente (`PrismaService` lê `process.env`, falha sem ela); `.env` ignorado (`git check-ignore` confirma); `.env.example` só com `postgres:postgres` local; `assertTestDatabase` recusa nome sem `_test`/`_e2e` em `ensureDatabase`, `truncateTodos` e no DROP do teste de migrações; o Vitest força `DATABASE_URL` de teste e o Playwright injeta a `e2e`.
- CI: serviço `postgres:16` com healthcheck, `TEST_DATABASE_URL`/`E2E_DATABASE_URL` e `db:test:prepare` (migrações) antes de `pnpm test`; SHAs das actions mantidos.
- `PrismaService`: `onModuleInit` captura a falha e só registra log; `pool.on('error')` presente; filtro 503 registrado em `configureApp`.
- `docker-compose.yml`: volume nomeado, healthcheck `pg_isready`, `${POSTGRES_PORT:-5432}:5432`.
- Docs: `AGENTS.md`, `README.md`, skills `api-nest` e `testes` atualizadas (menções a "em memória" corrigidas).

Provados: 12/12 (CA-5 por e2e; os demais por integração/unitário). Sem critérios visuais.
