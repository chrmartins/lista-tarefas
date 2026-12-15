# Evidências: Mural, modelo de dados e API dos recados

Rodada de revisão: 2 (ajuste "pode criar vazio")

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/notes.e2e-spec.ts › "CA-1: lista só os ativos, por position e depois id, com todos os campos; sem recados, []" | provado |
| CA-2 | integração | apps/api/test/notes.e2e-spec.ts › "CA-2: cria com texto aparado, padrões, z acima de todos e position no fim; position 0 empurra os outros" | provado |
| CA-3 | integração | apps/api/test/notes.e2e-spec.ts › "CA-3: texto vazio ou só com espaços cria e atualiza gravando vazio" | provado |
| CA-3 | integração | apps/api/test/notes.e2e-spec.ts › "CA-3: texto com 281, com NUL ou que não é texto dá 400 no criar e no atualizar, sem mudar o banco" | provado |
| CA-3 | unitário | packages/contracts/src/note.test.ts › "CA-3: texto aparado de até 280 caracteres no criar e no atualizar" | provado |
| CA-3 | unitário | packages/contracts/src/note.test.ts › "CA-3: texto vazio ou só com espaços é aceito e vira vazio no criar e no atualizar" | provado |
| CA-3 | unitário | packages/contracts/src/note.test.ts › "CA-3: recusa texto com 281, com NUL, não texto ou ausente no criar" | provado |
| CA-4 | integração | apps/api/test/notes.e2e-spec.ts › "CA-4: cor, largura, altura, x e y fora do limite, como texto ou null dão 400 com a mensagem do campo, sem mudar o banco" | provado |
| CA-4 | unitário | packages/contracts/src/note.test.ts › "CA-4: largura, altura, x e y nas pontas passam e fora delas são recusados" | provado |
| CA-4 | unitário | packages/contracts/src/note.test.ts › "CA-4: aceita só as cinco cores; amarelo e 14x14 são o padrão" | provado |
| CA-5 | integração | apps/api/test/notes.e2e-spec.ts › "CA-5: PATCH grava só o que veio; geometria e front sobem o z, texto e cor não; corpo vazio ou chave do servidor dá 400" | provado |
| CA-5 | unitário | packages/contracts/src/note.test.ts › "CA-5: atualizar é parcial, aceita front: true e recusa corpo vazio, z, position, id, chave desconhecida e front falso" | provado |
| CA-6 | integração | apps/api/test/notes.e2e-spec.ts › "CA-6: move para o início, o meio e o fim, devolve a lista e grava 0, 1, 2; posição inválida dá 400" | provado |
| CA-7 | integração | apps/api/test/notes.e2e-spec.ts › "CA-7: exclui e restaura com os mesmos campos; 404 ao excluir de novo, 409 ao restaurar ativo, 410 depois de 60 s; vencido sai na escrita seguinte" | provado |
| CA-8 | integração | apps/api/test/notes.e2e-spec.ts › "CA-8: id que não é inteiro positivo dá 400 e id inexistente dá 404 em PATCH, DELETE, move e restore" | provado |
| CA-9 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-9: aplicar a migração do mural mantém Todo, Board, Lane e Card, cria só Note e o migrate diff é vazio" | provado |
| CA-10 | integração | apps/api/test/notes.e2e-spec.ts › "CA-10: cinco criações e cinco front: true em paralelo não repetem z nem position" | provado |

- CA-10 depende de concorrência real: sem a trava ele falhou numa única execução observada pelo implementador; a falha sem trava é provável, mas não garantida a cada rodada.
- CA-8: na rota `move` a checagem de `MAX_DATABASE_ID` é redundante (o `indexOf` já dá 404), então nenhum teste a pega; o comportamento exigido (404) está provado.
- PATCH, move e restore em recado excluído (404 no PATCH/move) não têm teste; o critério não pede isso explicitamente, e o código filtra `deletedAt: null`.
- Rodada 2 julgou só o ajuste do CA-3 (vazio aceito e gravado como ""); o revisor não rodou testes, leu o código e os testes com o resultado informado (contracts 59, HTTP de notes 10). Os demais critérios seguem como na rodada 1.
- O teste antigo CA-12 do Kanban (`migracoes.e2e-spec.ts`) só mudou o preparo (aplica migrações posteriores antes do diff), registrado nas decisões; nenhuma expectativa mudou.

Veredito: APROVADO
