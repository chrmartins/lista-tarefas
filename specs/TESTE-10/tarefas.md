# Tarefas — poder desfazer a exclusão de uma tarefa

## Mapa
- Tocar: `apps/api/prisma/schema.prisma` + migração nova em `apps/api/prisma/migrations/`, `apps/api/src/todos/todos.service.ts` e `todos.controller.ts`, `apps/web/src/features/todos/{use-todos.ts,todos-panel.tsx}`, `apps/web/src/app/globals.css` (`.todo-notice`), `DESIGN.md`, `.github/skills/api-nest/SKILL.md`.
- Exemplo: `remove`/`update` do service (validação do id, 404 para id > 2147483647) e `removeTodo` de `use-todos.ts` (trava `updatingRef`, `Session.deleted`, `setQueryData` + `structuralSharing`, aprendizados do TESTE-7); o aviso atual é `notice`/`setNotice` em `todos-panel.tsx` (timer de 6 s hoje; `deleteDetails` é quem o define).
- Testes atuais: API `apps/api/test/todos.e2e-spec.ts` (bloco `DELETE /api/todos/:id`), `banco-indisponivel.e2e-spec.ts`, `migracoes.e2e-spec.ts`, `src/todos/todos.service.spec.ts`; web `detalhes-leitura.test.tsx` (helper `api(...)` com DELETE; ganha o ramo POST `restore`; três asserts `toHaveTextContent('Tarefa excluída.')` devem continuar passando), `todos-cache.test.tsx`, `todos-race.test.tsx`; e2e `apps/e2e/tests/jornada-agenda.spec.ts` (passos de exclusão no fim).
- Cuidados: ids na API são strings no service; `prisma migrate dev` cria a migração (`pnpm db:migrate`, banco de desenvolvimento) e o cliente é regerado por `prisma generate`; os testes da API precisam do banco no ar (`pnpm db:up`); para provar a janela, os testes de API gravam `deletedAt` direto no banco (pg/Prisma do teste), sem esperar 60 s; testes web com relógio falso: `notifyManager.setScheduler(queueMicrotask)` (aprendizados do TESTE-3), sem `user-event` (hover por `fireEvent.mouseEnter/mouseLeave`, foco por `focus()`).
- Focados: `pnpm --filter @lista-tarefas/api exec vitest run`; `pnpm --filter @lista-tarefas/web exec vitest run src/features/todos`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Migração e API

- [x] 1.1 `schema.prisma`: `deletedAt DateTime? @db.Timestamptz(3)` em `Todo`; `pnpm db:migrate` com nome `todo_deleted_at`; commitar a migração e conferir que o cliente foi regerado
- [x] 1.2 `TodosService`: constante `RESTORE_WINDOW_MS = 60_000`; `findAll` e `update` filtram `deletedAt: null` (o `update` vira `updateMany`/`findFirst` + update de forma que tarefa excluída dê 404 `Tarefa não encontrada`; método `purgeExpired()`: `deleteMany` onde `deletedAt` < agora − `RESTORE_WINDOW_MS`, chamado também em `create` depois de criar, CA-5)
- [x] 1.3 `remove(id)`: mesma validação de id; `updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } })`, `count 0` vira 404; depois chama `purgeExpired()` (CA-5)
- [x] 1.4 `restore(id)` + `@Post(':id/restore')` no controller (200): validação de id (400/404 como no `remove`), `updateMany` atômico (`id`, `deletedAt` não nulo e `>=` limite) zerando `deletedAt`; se `count 0`, lê a linha: inexistente 404, `deletedAt` nulo 409 `A tarefa não está excluída.`, vencida 410 `O prazo para desfazer a exclusão acabou.` (`GoneException`/`ConflictException`); devolve a `Todo` via `toTodo`; `purgeExpired()` roda depois de decidir o resultado (inclusive antes de lançar 409/410) e só apaga vencidas (CA-5)
- [x] 1.5 Teste do CA-1: `DELETE` responde 204 sem corpo, a linha continua no banco com `deletedAt`, GET sem intervalo e com `from`/`to` não a devolvem, `PATCH` nela dá 404, a outra tarefa fica igual e o próximo POST não reaproveita o id (`todos.e2e-spec.ts`; ajuste do CA-1 do TESTE-9 só se precisar, registrar)
- [x] 1.6 Teste do CA-2: ids inválidos dão 400; inexistente, acima de 2147483647 e segundo DELETE da mesma dão 404, sem mudar o `deletedAt` e sem sumir outra tarefa (`todos.e2e-spec.ts`; `todos.service.spec.ts` para a regra do service)
- [x] 1.7 Teste do CA-3: tarefa com descrição/importância/`done` excluída e restaurada volta idêntica (`toEqual` ao original), com `deletedAt` nulo e na mesma posição entre as outras no GET (`todos.e2e-spec.ts`)
- [x] 1.8 Teste do CA-4: restore com 400 (ids inválidos), 404 (inexistente e > 2147483647), 409 (ativa, restaurada duas vezes e `Promise.all` de dois restores com um só 200), 410 (`deletedAt` gravado 61 s atrás, continua excluída) e, em `banco-indisponivel.e2e-spec.ts`, 503 com id inválido ainda 400
- [x] 1.9 Teste do CA-5: com uma excluída há 61 s e outra há poucos segundos, em três cenários (DELETE de uma terceira, POST de nova tarefa, restore da recente) a vencida é apagada de vez (restore dela dá 404) e a recente continua restaurável; o restore da recente dentro da janela não a apaga; o restore da própria vencida dá 410 e, em seguida, 404 (`todos.e2e-spec.ts`)
- [x] 1.10 Teste do CA-6: em `migracoes.e2e-spec.ts`, linha inserida antes da migração do `deletedAt` (ou no banco da migração) continua com `deletedAt` nulo e a coluna aceita nulo; o teste de `migrate diff` existente continua passando
- [x] 1.11 `.github/skills/api-nest/SKILL.md`: nota de exclusão lógica (`deletedAt`, filtro em toda leitura, `restore`, janela e purga)

## 2. Cache e hook do web

- [x] 2.1 `RESTORE_ERROR` exportada (`Não foi possível desfazer a exclusão. Tente novamente.`) e `restoreTodo(id, onError?)` em `useTodos`: POST `/api/todos/:id/restore` com trava por id (`updatingIds`); 200 valida o corpo com `isTodo`, tira o id de `deleted` em todas as sessões e insere a tarefa nos caches cujo intervalo a contém (Dia, Semana, Mês, `all`), sem duplicar e sem GET extra; 4xx entrega a mensagem do servidor marcada como "encerra", o resto o `RESTORE_ERROR`
- [x] 2.2 Teste do CA-9 (lógica): GET do dia em voo ou semana/mês/atrasadas em cache, depois restore, não duplica nem ressuscita pelo GET atrasado e a tarefa aparece em todas as visões (`todos-race.test.tsx`/`todos-cache.test.tsx`)

## 3. Aviso com Desfazer

- [x] 3.1 `todos-panel.tsx`: o estado do aviso vira `{ kind: 'deleted', id, title } | { kind: 'restored' } | texto` (sem perder o `role="status"` e a classe `todo-notice`); `deleteDetails` define a exclusão desfazível, substituindo a anterior; o botão **Desfazer** dentro do aviso chama `restoreTodo`, desabilitado enquanto o POST corre
- [x] 3.2 Relógio do aviso: 8 s; `onMouseEnter`/`onFocus` dentro do aviso pausam e `onMouseLeave`/`onBlur` (foco que sai do aviso) reiniciam 8 s; teto de 50 s desde a exclusão (constante `UNDO_MAX_MS`); "Tarefa restaurada." também some em 8 s; o aviso fica no painel (não no Dia), então trocar de dia/visão o mantém
- [x] 3.3 Ao restaurar: aviso "Tarefa restaurada.", foco no checkbox da tarefa se o dia aberto for o dela (ao campo "Nova tarefa" se for outro), preservando a animação de posição já existente (`rememberPositions`); falha: `role="alert"` dentro do aviso com o botão mantido, 4xx troca o aviso pela mensagem do servidor e o encerra
- [x] 3.4 CSS do `.todo-notice` com o botão Desfazer (texto fantasma, cor de destaque, foco visível, alvo de 36 px, hover só em `(hover: hover)`, quebra de linha no celular) usando tokens, sem hex solto; `DESIGN.md`: regra do Desfazer e da pausa do aviso, e atualizar a regra do Excluir que diz que a exclusão é definitiva
- [x] 3.5 Teste do CA-7: excluir mostra "Tarefa excluída." com o botão Desfazer no `role="status"`, sem toast extra; segunda exclusão substitui o aviso e o Desfazer restaura só a nova; durante o POST o botão fica desabilitado e duplo clique envia um só (`detalhes-leitura.test.tsx`, helper `api` com ramo `restore`)
- [x] 3.6 Teste do CA-8: Desfazer envia um POST, a tarefa volta ao mesmo dia e à mesma posição, o aviso vira "Tarefa restaurada." sem botão, o foco vai ao checkbox (e ao campo "Nova tarefa" com outro dia aberto), a contagem da faixa e as atrasadas voltam (`detalhes-leitura.test.tsx`)
- [x] 3.7 Teste do CA-9 (tela): trocar de dia e para Semana/Mês mantém o aviso e o Desfazer; restaurar mostra a tarefa de volta em Dia, Semana, Mês e atrasadas; remontar o painel (como o recarregar) não mostra aviso (`detalhes-leitura.test.tsx`/`agenda-semana.test.tsx`)
- [x] 3.8 Teste do CA-10: com relógio falso, some em 8 s; hover pausa além de 8 s e soltar reinicia 8 s completos; foco dentro pausa e sair reinicia; some aos 50 s mesmo com hover; "Tarefa restaurada." some em 8 s (`detalhes-leitura.test.tsx`)
- [x] 3.9 Teste do CA-11: rede e 500 mostram o `alert` `Não foi possível desfazer a exclusão. Tente novamente.` com o botão mantido e nova tentativa envia outro POST; 410 com a mensagem do servidor mostra o alerta e encerra o aviso; a tarefa continua fora da lista (`detalhes-leitura.test.tsx`)

## 4. Jornada e2e

- [x] 4.1 Jornada e2e: estender `jornada-agenda.spec.ts` com passos "exclui pela lixeira e o aviso mostra Desfazer", "desfaz: a tarefa volta no mesmo lugar, aparece 'Tarefa restaurada.' e o foco está na tarefa", "exclui de novo e, ao recarregar, o aviso e o Desfazer somem e a tarefa continua excluída" (CA-3, CA-7, CA-8, CA-9), título único com `randomUUID()`
- [x] 4.2 Conferir se `acessibilidade.spec.ts` ou outro teste e2e que percorra o aviso "Tarefa excluída." precisa da parada de Tab do Desfazer; só ajustar o necessário e registrar em "Decisões tomadas sem consulta"

## 5. Revisão 1

- [x] 5.1 Teste do CA-9: em `desfazer-exclusao.test.tsx`, depois de excluir e desfazer (com o GET do Mês já carregado ou em voo), abrir a visão Mês e provar que a tarefa restaurada aparece uma única vez no Mês (e some de lá se o restore não tivesse sido aplicado ao cache)
