# API do Kanban: cartões e movimentos

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904

## Contexto

Com o quadro e as raias prontos (03), faltam os cartões: criar, ler, editar, excluir e mover (entre raias e dentro da mesma raia). Mover é uma operação só, numa transação, e dois movimentos seguidos terminam na ordem do último. A tela dos cartões (06 em diante) depende destes endpoints.

## O que muda

- Contratos de cartão em `contracts/kanban.ts` (a tabela `Card` já existe pela 03): `createCardSchema` (`title` 1 a 200 aparado, `description` opcional até 50.000, vazia vira ausente, as mesmas regras das tarefas), `updateCardSchema` (parcial, estrito), `moveCardSchema` (`laneId`, `position`).
- Endpoints:
  - `POST /api/kanban/lanes/:laneId/cards` `{ title, description? }`: cria no fim da raia; 201 com o cartão `{ id, laneId, title, description? }`.
  - `PATCH /api/kanban/cards/:id` `{ title?, description? }`: edita (descrição `''` remove).
  - `DELETE /api/kanban/cards/:id`: 204, exclusão definitiva.
  - `POST /api/kanban/cards/:id/move` `{ laneId, position }`: leva o cartão para a raia e para o índice (0 a n, n = cartões que a raia de destino tem sem ele); mesma raia reordena.
- O `GET /api/kanban` (03) passa a trazer os cartões de cada raia na ordem.

## Fora do escopo

- Tela (06 em diante).
- Ligar cartão a tarefa da agenda; prazo ou importância no cartão.
- Desfazer exclusão, limite de cartões por raia, busca.

## Critérios de aceite

- **CA-1** Dada uma raia, quando se cria um cartão com `title` válido (aparado, 1 a 200) e `description` opcional (aparada, até 50.000; vazia vira ausente), então a resposta é 201 com o cartão, ele entra no fim da raia e o `GET /api/kanban` o mostra
- **CA-2** Dado o corpo inválido (`title` vazio, só espaços, 201 caracteres, NUL ou não texto; `description` com 50.001 caracteres, NUL ou não texto), quando se cria, então a resposta é 400 com a mensagem do campo e nada é criado; raia inexistente dá 404 (e id não inteiro positivo 400)
- **CA-3** Dado um cartão, quando se edita `title` e/ou `description` (descrição `''` remove), então só o que veio muda e o `GET` mostra o resultado; corpo inválido, vazio ou com chave de movimento (`laneId`, `position`) é 400 e nada muda; cartão inexistente é 404
- **CA-4** Dado um cartão, quando se exclui, então a resposta é 204, ele some do `GET`, os seguintes da raia sobem sem buraco e uma segunda exclusão dá 404
- **CA-5** Dada uma raia com cartões, quando se move um deles para outra posição da mesma raia (para cima, para baixo, para a mesma, para o fim), então o `GET` mostra a ordem esperada e as posições no banco são 0 a n-1 sem repetição
- **CA-6** Dado um cartão, quando se move para outra raia numa posição (início, meio, fim), então ele sai da origem (que fecha o buraco) e entra na posição pedida no destino (que abre espaço), as duas raias ficam com posições 0 a n-1 e o `GET` confirma
- **CA-7** Dado um pedido de movimento inválido (raia de destino inexistente 404, cartão inexistente 404, posição acima do máximo, negativa ou não inteira 400, `laneId` ausente 400), quando se envia, então nada muda
- **CA-8** Dados vários movimentos disparados ao mesmo tempo (entre as mesmas raias, nos dois sentidos), quando todos terminam, então nenhum cartão some nem se duplica e as posições de cada raia são 0 a n-1 sem repetição; e dois movimentos em sequência do mesmo cartão terminam na posição do último
- **CA-9** Dada a raia apagada (03) com `moveCardsTo`, quando os cartões chegam ao destino, então eles ficam no fim, na mesma ordem relativa, com posições contíguas (prova a ligação com a 03) (acréscimo)

## Decisões do desenvolvedor

- Card: título de 1 a 200 caracteres; descrição opcional até 50.000, com as mesmas regras de texto das tarefas; o servidor valida, gera ids e posições e recusa id inexistente com 404; mover é uma operação só, numa transação, sem posições repetidas nem buracos; dois movimentos rápidos terminam na ordem do último.
- Card: contratos em `@lista-tarefas/contracts`, validação em runtime, testes HTTP.

## Decisões tomadas sem consulta

- Exclusão de cartão é definitiva (o card deixa o desfazer fora do escopo): não há `deletedAt` nem purga.
- `PATCH` não muda raia nem posição: mover é sempre `POST …/move`, para a operação ser transacional e ter um contrato só.
- Posição de destino como índice no final do movimento, 0 a n (n = cartões do destino sem o movido). O menu "Mover para…" da tela manda `n` (fim).
- Mesma trava de linha do quadro da 03 (`SELECT … FOR UPDATE`) para serializar movimentos de cartão e de raia, evitando que um movimento de cartão e uma exclusão de raia corram juntos.
- A resposta do `POST …/move` é o cartão atualizado (`{ id, laneId, title, description? }`); a tela já tem o resto.
- Ids e mensagens seguem a 03 (`title é obrigatório e deve ter de 1 a 200 caracteres`; descrição: mensagem do `todos`).
- `createCardSchema` perdeu o `laneId` (a raia vem da rota); a resposta dos cartões é `KanbanCardSummary` (`{ id, laneId, title, description? }`); mensagens novas `INVALID_CARD_UPDATE_MESSAGE` (corpo vazio ou com chave de movimento) e `INVALID_CARD_MOVE_MESSAGE`.
- A trava é `pg_advisory_xact_lock` (a mesma da 03), não `SELECT … FOR UPDATE`.
