## Commit

```
feat(todos): permite desfazer a exclusão logo após excluir (TESTE-10)

- Schema: Todo.deletedAt (Timestamptz) e migração 20261204223346_todo_deleted_at
  (só a coluna nova, nullable; linhas existentes continuam visíveis)
- API: DELETE vira exclusão lógica (204 sem corpo, contrato do TESTE-9 mantido);
  todas as leituras e o PATCH filtram deletedAt nulo
- API: POST /api/todos/:id/restore devolve a tarefa idêntica dentro de 60 s
  (409 não excluída, 410 prazo vencido, 404 inexistente ou purgada)
- API: purga oportunista das vencidas no DELETE, no POST e no restore; sem job
- Web: aviso "Tarefa excluída." ganha o botão Desfazer (só a última exclusão),
  pausa com hover ou foco, teto de 50 s; falha de rede e 4xx com alerta
- DESIGN.md e skills api-nest e testes atualizados; reverte a exclusão
  definitiva do TESTE-9
- Specs e evidências em specs/TESTE-10/

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## PR

Poder desfazer a exclusão de uma tarefa logo depois de excluir (TESTE-10)

Card: TESTE-10. Base: `59e611f`. Branch `release/TESTE-10`.

### O que muda

- **Reverte a exclusão definitiva do TESTE-9.** `DELETE /api/todos/:id` agora só marca `deletedAt` (exclusão lógica). A migração `20261204223346_todo_deleted_at` adiciona a coluna `deletedAt` (`Timestamptz(3)`, nula = ativa); as linhas que já existem ficam com `deletedAt` nulo, ou seja, continuam visíveis. Nenhuma mudança em `packages/contracts`.
- **Contrato do DELETE mantido:** 204 sem corpo; id inválido 400; inexistente, acima de 2147483647 ou já excluída 404; banco fora 503.
- **Restauro:** `POST /api/todos/:id/restore` devolve a `Todo` completa (200), com o mesmo id, posição e campos. Só funciona dentro da janela de **60 s do servidor** (relógio do service). Fora dela responde 410 `O prazo para desfazer a exclusão acabou.`; restaurar uma tarefa que não está excluída dá 409 `A tarefa não está excluída.`; inexistente ou já purgada dá 404.
- **Purga oportunista:** as vencidas são apagadas de vez no `DELETE`, no `POST` (criação) e no `restore`. Não há job agendado: sem nenhuma dessas chamadas, a linha vencida fica no banco (tabela pequena, sem índice em `deletedAt`). No restore, a purga roda depois de decidir o resultado, então a linha restaurada nunca é apagada.
- **Teto de 50 s no web:** o aviso some no máximo 50 s após a exclusão. A janela do servidor é 60 s; a folga de 10 s cobre relógio e latência. Quem deixa o ponteiro parado sobre o aviso por 50 s o vê fechar, e se o servidor ainda responder 410 aparece a mensagem de janela expirada.
- **Aviso com Desfazer (Dia):** o `role="status"` "Tarefa excluída." ganha o botão **Desfazer** no mesmo lugar, sem toast nem `alertdialog`. Só a última exclusão pode ser desfeita (outra exclusão substitui o aviso). O aviso some em 8 s, mas hover ou foco dentro dele pausam o relógio; ao sair, recomeça com 8 s inteiros. Trocar de dia ou de visão mantém o aviso; recarregar a página o perde. A área do aviso tem só a largura do texto e do botão, para a pausa não disparar com o ponteiro em qualquer ponto da faixa da lista.
- **Ao desfazer:** a tarefa volta ao mesmo dia e à mesma posição; o aviso vira "Tarefa restaurada." (sem botão); o foco vai ao checkbox da tarefa, ou ao campo "Nova tarefa" se o dia aberto for outro. Ela reaparece na faixa, na Semana, no Mês e nas atrasadas, sem GET extra e sem duplicar.
- **Falhas:** rede ou 5xx mostram `role="alert"` "Não foi possível desfazer a exclusão. Tente novamente." com o botão mantido; 4xx (410, 409, 404) mostra a mensagem do servidor num alerta e encerra o aviso. Em ambos, a tarefa continua fora da lista.
- **DESIGN.md:** regra do Desfazer e da pausa do aviso; a regra "exclusão definitiva" do Excluir foi atualizada.

Fora do escopo: atalho de teclado, desfazer várias exclusões, desfazer depois de recarregar, lixeira ou tela de excluídas, desfazer outras ações, job de limpeza.

### Evidências

| Critério | Tipo | Teste |
|---|---|---|
| CA-1 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-1: DELETE marca deletedAt, esconde a tarefa de todas as leituras e do PATCH e não reaproveita o id" |
| CA-2 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-2: DELETE inválido dá 400, inexistente ou já excluído dá 404 e o segundo DELETE não muda o deletedAt" |
| CA-2 | unitário | `apps/api/src/todos/todos.service.spec.ts` › "CA-2: remove é exclusão lógica: a linha fica com deletedAt e o segundo remove dá 404 sem mudá-lo" |
| CA-3 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-3: restore devolve a tarefa idêntica, com deletedAt nulo e na mesma posição" |
| CA-4 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-4: restore recusa id inválido (400), inexistente (404), ativa ou repetida (409) e vencida (410)" |
| CA-4 | integração | `apps/api/test/banco-indisponivel.e2e-spec.ts` › "CA-4: restore com o banco fora responde 503 e id inválido continua 400" |
| CA-5 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-5: o DELETE sozinho é o gatilho da purga", "CA-5: o POST é o gatilho da purga", "CA-5: o restore da recente apaga a vencida sem apagar a restaurada", "CA-5: restore da própria vencida dá 410 na primeira vez e 404 depois" |
| CA-6 | integração | `apps/api/test/migracoes.e2e-spec.ts` › "CA-6: linhas existentes antes da migração do deletedAt continuam visíveis e a coluna aceita nulo"; "CA-11: prisma migrate diff entre as migrações e o schema.prisma não mostra diferença" |
| CA-7 | componente | `apps/web/src/features/todos/desfazer-exclusao.test.tsx` › "CA-7: excluir mostra o aviso com Desfazer, sem toast nem alertdialog; a segunda exclusão substitui o aviso" e "CA-7: durante o POST o botão fica desabilitado e o duplo clique envia um só restore" |
| CA-8 | componente | `apps/web/src/features/todos/desfazer-exclusao.test.tsx` › "CA-8: Desfazer envia um POST, a tarefa volta à mesma posição, o aviso vira "Tarefa restaurada." e o foco vai ao checkbox" e "CA-8: a tarefa atrasada volta às atrasadas e, com outro dia aberto, o foco vai a "Nova tarefa"" |
| CA-8 | e2e | `apps/e2e/tests/jornada-agenda.spec.ts` › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "desfaz: a tarefa volta, aparece "Tarefa restaurada." e o foco está na tarefa" |
| CA-9 | componente | `apps/web/src/features/todos/desfazer-exclusao.test.tsx` › "CA-9: trocar de dia e de visão mantém o aviso; ao desfazer a tarefa volta em Dia, Semana e Mês e não duplica", "CA-9: remontar o painel (como recarregar a página) não mostra aviso nem Desfazer", "CA-9: restore com o GET do Mês em voo e atrasado não perde nem duplica a tarefa em Dia, Semana e atrasadas", "CA-9: com o Mês já carregado, depois de excluir e desfazer, abrir o Mês mostra a tarefa restaurada uma única vez" |
| CA-9 | e2e | `apps/e2e/tests/jornada-agenda.spec.ts` › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "exclui de novo e, ao recarregar, o aviso e o Desfazer somem e a tarefa continua excluída" |
| CA-10 | componente | `apps/web/src/features/todos/desfazer-exclusao.test.tsx` › "CA-10: o aviso some em 8 s sem hover nem foco", "CA-10: com o ponteiro dentro ele continua além dos 8 s e, ao sair, recomeça com 8 s inteiros", "CA-10: com o foco dentro ele continua à vista e, ao tirar o foco, recomeça com 8 s inteiros", "CA-10: passados 50 s desde a exclusão o aviso some mesmo com o ponteiro dentro", "CA-10: "Tarefa restaurada." também some depois de 8 s" |
| CA-11 | componente | `apps/web/src/features/todos/desfazer-exclusao.test.tsx` › "CA-11: quando %s o alerta aparece, o botão é mantido e uma nova tentativa envia outro POST", "CA-11: 410 mostra a mensagem do servidor num alerta, encerra o aviso e a tarefa continua fora da lista" |
| CA-12 | visual | conferir no localhost (ver abaixo) |

Os testes do TESTE-9 não foram alterados (conferido no `git status`): o DELETE e a listagem seguem passando sem mudança de expectativa.

### Visual a conferir

- **CA-12** (visual): no localhost, Dia › excluir uma tarefa. O aviso "Tarefa excluída." deve mostrar o botão **Desfazer** como texto discreto no próprio aviso, legível (contraste AA sobre o fundo do aviso, `--color-primary`), com foco visível e coerente com o resto do `DESIGN.md`. No celular, o botão pode ir para a linha de baixo.

### Como ver funcionando

- `pnpm test:qa`: jornada em câmera lenta (exclui, desfaz, recarrega e confere que o aviso sumiu).
- No localhost (`pnpm dev`, porta 3000): Dia › lixeira de uma tarefa › aviso "Tarefa excluída." com Desfazer. Para testar a janela, espere mais de 60 s e clique em Desfazer: a API responde 410 e o aviso mostra a mensagem do servidor.

### Decisões

Do desenvolvedor:
- Abordagem C: exclusão lógica com `POST .../restore`; o servidor só restaura dentro da janela, com mensagem clara em português. Reverte a exclusão definitiva do TESTE-9.
- Purga das vencidas também na criação (POST) e no restore, não só no DELETE, para não reter dado excluído indefinidamente.
- Só a última exclusão pode ser desfeita; falha de API mantém o botão; janela expirada encerra o aviso.
- Sem atalho de teclado, sem aprovação visual, sem screenshots.

Tomadas sem consulta:
- Janela de 60 s no servidor e teto de 50 s no web (o aviso pode ficar aberto além de 8 s com hover ou foco).
- Ao sair do hover ou do foco, o relógio recomeça com 8 s inteiros.
- 409 para "não está excluída" e 410 para "janela expirada".
- No restore, `updateMany` condicional (sem ler antes) dá um só vencedor para chamadas simultâneas; a purga roda depois.
- Relógio do service (`new Date()`) para a janela, como o `createdAt`.
- Sem índice em `deletedAt` e sem mudança de contrato.
- Foco ao restaurar no checkbox da tarefa; se o dia aberto for outro, no campo "Nova tarefa".
- Testes web em arquivo novo (`desfazer-exclusao.test.tsx`), para não mexer no `detalhes-leitura.test.tsx`.
- `update` do service passou a `updateMany` + `findFirst` com `deletedAt: null` (404 para tarefa excluída).
- Contraste do Desfazer conferido no tema escuro, o único do app: 6,9:1 sobre o fundo da página.
- A migração foi aplicada no banco de desenvolvimento com `pnpm db:migrate`.

### Dívidas encontradas (sugestões de cards futuros)

- `apps/e2e/tests/jornada-tarefas.spec.ts` usa `.last()` para achar tarefas criadas; preferir localizar pelo título.
- `apps/e2e/tests/acessibilidade.spec.ts` mede estilos e animação no navegador; avaliar mover para componente e inspeção visual.
- 4 avisos `no-base-to-string` (oxlint) já existentes em `agenda-criacao.test.tsx` (`init.body`) e `agenda-semana.test.tsx` (`url`); tipar o mock de fetch ou usar `String(...)`.
- `pnpm test` e `test:acceptance` da raiz sobem o e2e em 3000/3001 por padrão, ocupadas no dev: usar `WEB_PORT=3100 API_PORT=3101`.
- `getByRole('region')` casa também o Card "Suas tarefas"; filtrar pelo nome.
- Chromium: `text-decoration` atravessa filhos flex do `li`; só `float` no filho interrompe.
- Tokens de hover com `color-mix` (oklab) quebram a medição de contraste em RGB; usar hex.
