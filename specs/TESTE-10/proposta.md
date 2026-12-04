# Poder desfazer a exclusão de uma tarefa logo depois de excluir

Card: TESTE-10
Base: 59e611fbead0e4b20d467f5e5eb50f1244ef91f9
Aprovação visual: não

## Contexto

Desde o TESTE-9 a exclusão é definitiva: quem apaga a tarefa errada perde título, descrição e importância sem volta. O card pede "poder desfazer a exclusão de uma tarefa logo depois de excluir". A solução aprovada (abordagem C) é exclusão lógica: o `DELETE` só marca `deletedAt`, e um `POST /api/todos/:id/restore` limpa a marca, **só dentro de uma janela de tempo imposta pelo servidor**. O aviso "Tarefa excluída." (já existente, `role="status"`) ganha o botão **Desfazer**. Cabe numa spec só (migração, API, cache e aviso do web).

## O que muda

- **Schema/migração:** `Todo.deletedAt DateTime? @db.Timestamptz(3)` (nulo = tarefa ativa), migração nova commitada (`pnpm db:migrate`). Linhas existentes ficam com `deletedAt` nulo, ou seja, visíveis.
- **API, `TodosService`:**
  - `remove(id)` passa a ser exclusão lógica (`updateMany` onde `id` e `deletedAt` nulo; `count 0` vira 404). Mantém o contrato do TESTE-9: 204 sem corpo; 400 id inválido; 404 inexistente, acima de 2147483647 ou já excluída; 503 banco fora. **Purga oportunista** (método `purgeExpired()`, `deleteMany` das linhas com `deletedAt` anterior a agora − janela) roda no `remove`, no `create` (POST) e no `restore`, para dado excluído não ficar guardado indefinidamente.
  - `restore(id)` (`POST /api/todos/:id/restore`, 200 com a `Todo` completa): `updateMany` atômico onde `id`, `deletedAt` não nulo e `deletedAt >= agora − janela`, zerando `deletedAt`. Se nada mudou, consulta a linha para escolher o erro (a purga do restore roda **depois** de decidir o resultado e antes de responder, e só apaga vencidas; assim a linha restaurada nunca é apagada e o restore de uma vencida ainda dá 410 na primeira vez e 404 depois): 404 `Tarefa não encontrada` (inexistente, acima de 2147483647 ou já purgada), 409 `A tarefa não está excluída.`, 410 `O prazo para desfazer a exclusão acabou.`; id inválido 400 (mesma mensagem do PATCH); banco fora 503 (filtro existente).
  - **Janela do servidor: 60 s** (constante `RESTORE_WINDOW_MS`), medida com o relógio do service (`new Date()`, como o `createdAt`), não o do banco.
  - Todas as leituras e escritas filtram `deletedAt: null`: `findAll` (sem intervalo e com `from`/`to`, que alimenta Dia, Semana, Mês e atrasadas), `update` (PATCH de tarefa excluída dá 404) e o próprio `remove`.
- **Web, `use-todos.ts`:** `restoreTodo(id, onError?)` (POST com trava por id), que devolve a tarefa aos caches (`['todos', data]`, intervalos Semana/Mês, `['todos','all']`) onde ela se encaixa e tira o id de `session.deleted` das sessões (a mesma armadilha do `structuralSharing` dos TESTE-7/9: só mexer no array não basta). Erro 4xx devolve a mensagem do servidor com um sinal de "encerrar o aviso"; rede e 5xx devolvem `Não foi possível desfazer a exclusão. Tente novamente.` (constante `RESTORE_ERROR`).
- **Web, `todos-panel.tsx`:** o aviso passa a ter forma de "exclusão desfazível" (`{ id, title }`), no mesmo `<p role="status" className="todo-notice">`, com o botão **Desfazer** dentro. Regras: só a última exclusão pode ser desfeita (outra exclusão substitui o aviso); o aviso some 8 s depois de aparecer, **mas hover ou foco dentro dele pausam o relógio, e ao sair ele recomeça com 8 s inteiros**; teto absoluto de 50 s desde a exclusão (ver decisões); trocar de dia ou de visão mantém o aviso; recarregar a página o perde. Ao desfazer: aviso "Tarefa restaurada." (o botão some, o aviso volta ao relógio de 8 s), e o foco vai ao checkbox da tarefa restaurada (ou, se o dia aberto for outro, ao campo "Nova tarefa").
- **Web, falha:** rede/5xx: `role="alert"` "Não foi possível desfazer a exclusão. Tente novamente." dentro do aviso, botão mantido para nova tentativa; 4xx (410 janela expirada, 409, 404): mensagem do servidor num `role="alert"` e o aviso é encerrado.
- `DESIGN.md` (regra do Desfazer e da pausa do aviso; a regra "exclusão definitiva" do Excluir é atualizada) e `.github/skills/api-nest/SKILL.md` (exclusão lógica com `deletedAt`, `restore`, janela). `contratos-typescript` não muda: o restore devolve a `Todo` que já existe.

## Fora do escopo

- Desfazer por atalho de teclado, desfazer várias exclusões (só a última), desfazer depois de recarregar a página, lixeira/tela de itens excluídos.
- Desfazer outras ações (concluir, editar).
- Tarefa excluída nunca é listada nem editável: não há "ver excluídas".
- Job agendado de limpeza: a purga é só a oportunista (DELETE, POST e restore); sem nenhuma dessas chamadas a linha vencida fica no banco (sem índice em `deletedAt`: tabela pequena).
- Mudar o contrato `packages/contracts`, autenticação e permissões (o app não tem usuários).
- Screenshots e aprovação visual.

## Critérios de aceite

- **CA-1** Dado duas tarefas existentes, quando `DELETE /api/todos/:id` de uma, então responde 204 sem corpo, a linha continua no banco com `deletedAt` preenchido, nenhuma leitura a devolve (GET sem intervalo e com `from`/`to`), `PATCH` nela dá 404, a outra continua igual e o id não é reaproveitado
- **CA-2** Dado id inválido (`abc`, `0`, `-1`, `1.5`, `1e3`), inexistente, acima de 2147483647 ou já excluído, quando `DELETE /api/todos/:id`, então responde 400 `id deve ser um inteiro positivo` ou 404 `Tarefa não encontrada` (o segundo DELETE da mesma tarefa não muda o `deletedAt`) e nada some
- **CA-3** Dado uma tarefa com descrição, importância e conclusão e excluída há menos de 60 s, quando `POST /api/todos/:id/restore`, então responde 200 com a tarefa idêntica à de antes (mesmo id, `createdAt` e todos os campos), `deletedAt` volta a nulo e o GET a lista na mesma posição entre as demais
- **CA-4** Dado `POST /api/todos/:id/restore` que não é um restauro válido, quando o id é inválido, então 400; inexistente, acima de 2147483647 ou purgado, então 404 `Tarefa não encontrada`; tarefa não excluída (inclusive a restaurada duas vezes ou em duas chamadas simultâneas, em que só uma vence), então 409 `A tarefa não está excluída.`; excluída há mais de 60 s, então 410 `O prazo para desfazer a exclusão acabou.` e continua excluída; com o banco fora, então 503 `Banco de dados indisponível`
- **CA-5** Dado uma tarefa excluída há mais de 60 s e outra excluída há pouco, quando se faz um `DELETE`, um `POST /api/todos` ou um `POST .../restore` (cada um num cenário próprio), então a linha vencida é apagada de vez (restore dela dá 404) e a recente continua restaurável; no restore, a tarefa restaurada dentro da janela nunca é apagada, e o restore da própria vencida responde 410 na primeira vez e 404 depois
- **CA-6** Dado um banco com a migração inicial e linhas existentes, quando a migração do `deletedAt` é aplicada, então as linhas continuam visíveis (`deletedAt` nulo), a coluna aceita nulo e `prisma migrate diff` entre as migrações e o `schema.prisma` não mostra diferença
- **CA-7** Dado uma tarefa no Dia, quando ela é excluída e a API responde 204, então o aviso `role="status"` "Tarefa excluída." mostra o botão **Desfazer** (no mesmo lugar do aviso de hoje, sem toast novo, sem `alertdialog`); uma segunda exclusão substitui o aviso e desfaz só a nova (o `Desfazer` da primeira não existe mais); enquanto o POST está em andamento o botão fica desabilitado e um duplo clique envia um único restore
- **CA-8** Dado o aviso com Desfazer, quando a pessoa clica nele e a API responde 200, então um único `POST /api/todos/:id/restore` é enviado, a tarefa reaparece no mesmo dia e na mesma posição da lista, o aviso passa a "Tarefa restaurada." sem o botão, o foco vai ao checkbox da tarefa (ou ao campo "Nova tarefa" se o dia aberto for outro) e ela volta à contagem da faixa de dias e às atrasadas
- **CA-9** Dado o aviso com Desfazer, quando a pessoa troca de dia ou de visão (Semana, Mês) antes do fim, então o aviso e o Desfazer continuam; ao desfazer, a tarefa reaparece em Dia, Semana, Mês e atrasadas (sem ressuscitar por um GET atrasado nem duplicar); ao recarregar a página o aviso e o Desfazer não existem mais
- **CA-10** Dado o aviso com Desfazer, quando passam 8 s sem hover nem foco, então ele some; com o ponteiro ou o foco dentro dele, ele continua à vista além dos 8 s; ao tirar o ponteiro e o foco, ele recomeça com 8 s inteiros; passados 50 s desde a exclusão ele some mesmo assim; e o aviso "Tarefa restaurada." também some depois de 8 s
- **CA-11** Dado que a API falha ao desfazer, quando a pessoa clica em Desfazer, então rede ou 5xx mostram `role="alert"` "Não foi possível desfazer a exclusão. Tente novamente." com o botão mantido (nova tentativa envia outro POST); um 4xx (ex.: 410 janela expirada) mostra a mensagem do servidor num `role="alert"` e encerra o aviso; em ambos a tarefa continua fora da lista
- **CA-12** Dado o aviso com Desfazer, quando se olha o botão e o aviso, então o Desfazer é um botão discreto de texto no próprio aviso, legível com contraste AA, com estado de foco visível e coerente com o resto do `DESIGN.md` (visual)

## Decisões do desenvolvedor

- Abordagem C: exclusão lógica (`deletedAt`) com `POST /api/todos/:id/restore`; o servidor só restaura dentro da janela, e fora dela responde erro com mensagem clara em português. Reverte a decisão "exclusão definitiva" do TESTE-9.
- DELETE vira exclusão lógica mantendo o contrato do TESTE-9 (204; 404 para inexistente ou já excluída). Todas as leituras (lista, Dia, Semana, Mês, atrasadas, PATCH, DELETE) filtram `deletedAt` nulo. Exige migração Prisma commitada.
- Restore de tarefa não excluída dá erro definido; de inexistente 404; banco fora 503. Restaura o mesmo id, a mesma posição e todos os campos idênticos.
- Botão "Desfazer" dentro do aviso `role="status"` existente, na mesma posição, sem toast novo.
- O aviso dura 8 s, mas não some enquanto o mouse ou o foco estiver nele.
- Ao desfazer: mesmo dia e posição, "Tarefa restaurada.", foco na tarefa (se o dia aberto for outro, foco em "Nova tarefa").
- Só a última exclusão pode ser desfeita; nova exclusão substitui o aviso.
- Falha da API ao desfazer: `role="alert"` "Não foi possível desfazer a exclusão. Tente novamente.", botão mantido; erro do servidor de janela expirada mostra mensagem própria e encerra o aviso.
- Trocar de dia/visão durante a janela mantém o desfazer; ao restaurar a tarefa reaparece em Dia, Semana, Mês e atrasadas; sem desfazer depois de recarregar.
- Sem atalho de teclado; sem aprovação visual nem screenshots.
- A jornada estende `apps/e2e/tests/jornada-agenda.spec.ts`; `DESIGN.md` e as skills `api-nest`/`contratos-typescript` entram no escopo se necessário.

- Aprovou a spec com um ajuste: a purga das vencidas roda também na criação (POST) e no restore, não só no DELETE, para não reter dado excluído indefinidamente. No restore a purga roda depois de decidir o resultado e só apaga vencidas.
- Aceitou as decisões 1 a 6 do resumo: teto de 50 s no web com janela de 60 s no servidor; relógio reinicia com 8 s inteiros; 409/410/404 do restore; purga oportunista; 4xx encerra o aviso; foco no checkbox.

## Decisões tomadas sem consulta

- **Janela do servidor 60 s e teto do web 50 s:** o aviso pode ficar aberto além de 8 s (hover/foco), então a janela do servidor é bem maior que os 8 s; o web limita o aviso a 50 s desde a exclusão e deixa 10 s de folga para relógio e latência. Quem mantém o mouse parado sobre o aviso por 50 s o vê fechar (caso raro, melhor que oferecer um Desfazer que o servidor recusa). Se mesmo assim o servidor responder 410, o CA-11 cobre.
- **Ao sair do hover/foco o relógio reinicia com 8 s inteiros** (em vez de continuar do ponto pausado): mais previsível para quem acabou de ler o aviso.
- **Códigos do restore:** 409 para "não está excluída" (conflito de estado) e 410 para "janela expirada" (existiu e já não é restaurável).
- **Ordem da purga no restore:** o `updateMany` e a escolha do erro vêm primeiro; a purga das vencidas roda depois, então não apaga a linha restaurada e o restore de uma vencida dá 410 uma vez e 404 nas seguintes (a purga da própria linha acontece nessa chamada). A escolha de purgar em DELETE, POST e restore passou a ser do desenvolvedor (ver acima).
- **Atomicidade:** restore e remove usam `updateMany` condicional (sem ler antes), para que duas chamadas simultâneas tenham um só vencedor.
- **Relógio do service** (`new Date()`) para a janela, como o `createdAt`, porque a VM do Docker pode divergir do relógio do host.
- **Sem índice em `deletedAt`** e sem mudança em `packages/contracts`: a tabela é pequena e o restore devolve a `Todo` existente.
- **Mensagens 4xx do restore:** o web usa a mensagem do servidor (como o `readErrorMessage` já faz no DELETE) e encerra o aviso em qualquer 4xx.
- **Testes do TESTE-9 que esperavam exclusão definitiva:** nenhum assert dos testes de API (`todos.e2e-spec.ts` CA-1/2/3 do DELETE, `banco-indisponivel` CA-4) depende de a linha sumir do banco: devem continuar passando sem mudança (só a listagem é conferida). `detalhes-leitura.test.tsx` confere o aviso por `toHaveTextContent('Tarefa excluída.')` (substring), e a Desfazer dentro do aviso não quebra isso; o `api()` do mock ganha o ramo `POST .../restore`. Se algum teste antigo precisar mudar, registrar aqui. Textos do `DESIGN.md` e do TESTE-9 que dizem "exclusão definitiva" são atualizados no `DESIGN.md`.
- **Foco ao restaurar no mesmo dia:** no checkbox da tarefa (o primeiro controle da linha, e o que o implementador já focaliza em outros fluxos).
- **A jornada estende `jornada-agenda.spec.ts`** com poucos passos (desfazer e perder o desfazer ao recarregar); pausa, teto, falhas e troca de visão ficam em teste de componente com relógio falso.
- **Testes web em arquivo novo** (`desfazer-exclusao.test.tsx`) em vez de `detalhes-leitura.test.tsx`: o mock precisa de exclusão lógica em memória e relógio falso, e o arquivo antigo ficou intacto (os três asserts `Tarefa excluída.` continuam passando sem mudança).
- **Foco ao restaurar:** se o filtro esconde a tarefa restaurada ou o dia aberto é outro (ou a visão é Mês), o foco vai ao campo "Nova tarefa". Em falha de rede/5xx o foco volta ao botão Desfazer.
- **Aviso de 4xx:** vira só um `role="alert"` (classe `todo-error`) que some em 8 s, no lugar do `role="status"`.
- **Tema:** o app só tem o tema escuro (`DESIGN.md`/`globals.css`), então o contraste do Desfazer (`--color-primary` #b99b7d) foi conferido nele: 6,9:1 sobre o fundo da página, 5,9:1 sobre o canvas do cartão e 5,0:1 sobre a superfície.
- **`acessibilidade.spec.ts`** não percorre o aviso: nada mudou (tarefa 4.2).
- **`update` no service** passou de `update` + `P2025` para `updateMany` + `findFirst` com `deletedAt: null` (404 para tarefa excluída).
- **Banco de desenvolvimento:** `pnpm db:migrate` aplicou a migração `20261204223346_todo_deleted_at` (só a coluna `deletedAt` nullable) no banco de desenvolvimento do desenvolvedor.

## Direção visual

- **Referências:** nenhuma imagem; mantém o design system atual (`DESIGN.md`, aviso `.todo-notice`).
- **Tokens:** mantém os atuais. O Desfazer é um botão de texto (fantasma) na mesma cor de destaque dos links do projeto, sobre o fundo do aviso, com contraste de texto AA (4,5:1) e anel de foco já usado nos outros botões; alvo de toque de 36 px; hover só em `(hover: hover)`. O implementador confere o contraste do par no fundo do aviso, já que ele é o texto novo.
- **Layout:** o aviso continua onde está hoje (acima da lista); o texto à esquerda e o botão logo depois, na mesma linha; no celular o botão quebra para a linha de baixo se não couber.
- **Temas:** os dois que o projeto já tem (claro e escuro), pelos tokens.
