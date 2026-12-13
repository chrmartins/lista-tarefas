# API do Kanban: banco, contratos, quadro e raias

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904

## Contexto

O Kanban tem quadro, raias e cartões próprios, separados das tarefas da agenda. Esta spec cria o banco (migração nova, sem mexer em `Todo`), os contratos compartilhados e o módulo Nest `kanban` com o quadro e as raias. Os cartões e seus movimentos vêm na 04. O servidor é a fonte da verdade: valida limites, gera ids e posições, recusa id inexistente (404), e mover é uma operação só, numa transação.

## O que muda

- `schema.prisma`: `Board`, `Lane` (`name` até 50, `position`), `Card` (`title` 200, `description` text, `position`, `createdAt`; já criado aqui, só usado na 04). Migração nova (skill `migracao-prisma`), com teste que prova que `Todo` e seus dados não mudam.
- `packages/contracts/src/kanban.ts` publicado em `index.ts`: tipos `KanbanBoard`, `KanbanLane`, `KanbanCard` e esquemas zod (`createLaneSchema`, `renameLaneSchema`, `moveLaneSchema`, `deleteLaneQuerySchema`; já com os de cartão da 04), constantes `MAX_LANES = 10`, `MAX_LANE_NAME_LENGTH = 50` e as mensagens de erro.
- Módulo `apps/api/src/kanban/` (controller, service, module) ligado ao `AppModule`.
- Endpoints (prefixo `/api/kanban`):
  - `GET /api/kanban`: `{ lanes: [{ id, name, cards: [...] }] }`, raias e cartões na ordem. Na primeira chamada cria o quadro com "A fazer", "Fazendo" e "Feito".
  - `POST /api/kanban/lanes` `{ name }`: cria no fim; 201 com a raia.
  - `PATCH /api/kanban/lanes/:id` `{ name }`: renomeia.
  - `POST /api/kanban/lanes/:id/move` `{ position }`: posição final (0 a n-1) da raia.
  - `DELETE /api/kanban/lanes/:id?moveCardsTo=<id>`: 204.
- `scripts/test-db.mjs` e `test/support/db.ts`: esvaziar também as tabelas do Kanban (e2e e testes da API).

## Fora do escopo

- Cartões e movimentos de cartão (04) e toda a tela (05 em diante).
- Mais de um quadro, usuários, permissões, exclusão lógica de raia.
- Unicidade de nome de raia.

## Critérios de aceite

- **CA-1** Dado um banco sem quadro, quando se chama `GET /api/kanban` (inclusive duas vezes ao mesmo tempo), então existe um único quadro com as raias "A fazer", "Fazendo" e "Feito", nessa ordem e sem cartões, com os mesmos ids nas chamadas seguintes
- **CA-2** Dado o quadro, quando se cria uma raia com `name` válido (aparado, 1 a 50 caracteres), então ela entra no fim, a resposta é 201 com `id` e `name` aparado, e o `GET` a mostra na última posição
- **CA-3** Dado o quadro, quando o `name` é vazio, só espaços, tem 51 caracteres, não é texto, contém NUL ou falta o corpo, então a resposta é 400 com a mensagem de nome e nada é criado
- **CA-4** Dado um quadro com 10 raias, quando se cria outra, então a resposta é 409 com a mensagem do limite e o quadro continua com 10
- **CA-5** Dado o quadro, quando se renomeia uma raia com nome válido, então a resposta traz o nome aparado e o `GET` o mostra; com nome inválido a resposta é 400 e o nome não muda
- **CA-6** Dado um id de raia que não existe (ou acima do máximo do banco), quando se renomeia, move ou apaga, então a resposta é 404 e nada muda; id que não é inteiro positivo é 400 (acréscimo)
- **CA-7** Dado o quadro com 4 raias, quando se move uma para outra posição (para a esquerda, para a direita, para a mesma, para o fim), então a ordem do `GET` é a esperada e as posições no banco são 0 a n-1 sem repetição; posição fora de 0 a n-1 ou não inteira dá 400 e nada muda
- **CA-8** Dados vários movimentos de raia disparados ao mesmo tempo, quando todos terminam, então as posições são 0 a n-1 sem repetição nem buraco e nenhuma raia some; e dois movimentos em sequência terminam na ordem do último (acréscimo)
- **CA-9** Dada uma raia sem cartões, quando se apaga, então a resposta é 204, ela some do `GET` e as outras mantêm a ordem, sem buracos
- **CA-10** Dada uma raia com cartões, quando se apaga sem `moveCardsTo`, então a resposta é 409 com a mensagem que diz quantos cartões há e nada é apagado; com `moveCardsTo` de outra raia existente, os cartões vão para o fim dela na mesma ordem e a raia é apagada numa operação só; `moveCardsTo` inexistente dá 404 e `moveCardsTo` igual à própria raia dá 400, sem mudar nada
- **CA-11** Dado um quadro com uma única raia, quando se tenta apagá-la (com ou sem cartões), então a resposta é 409 com a mensagem de que o quadro precisa de ao menos uma raia e nada muda
- **CA-12** Dada a migração nova, quando ela é aplicada sobre um banco com tarefas, então a tabela `Todo` e as linhas continuam iguais, e o schema do Prisma e as migrações batem (`migrate diff`)

## Decisões do desenvolvedor

- Card: um quadro só; já vem com "A fazer", "Fazendo" e "Feito"; nome de 1 a 50 caracteres sem espaços nas pontas; até 10 raias; o quadro nunca fica sem raias; apagar raia com cartões exige mover os cartões para outra raia (não existe apagar junto).
- Card: o servidor valida os limites, gera ids e posições, recusa id inexistente com 404; mover é uma operação só, numa transação, sem posição repetida nem buraco que mude a ordem; dois movimentos seguidos terminam na ordem do último.
- Card: contratos em `@lista-tarefas/contracts` com validação em runtime; migração nova sem mexer em `Todo`; módulo Nest próprio com testes HTTP.

- P13, aprovada como sugerida: nomes de raia repetidos são aceitos.
- Lembrete ao orquestrador: a migração desta spec é aplicada no banco de desenvolvimento pelo desenvolvedor quando a spec terminar; incluir esse aviso no resumo final da 03.

## Decisões tomadas sem consulta

- Quadro criado na primeira leitura (e não por `INSERT` na migração): o e2e esvazia as tabelas antes de cada execução e a migração não pode depender de dados; a criação é idempotente (trava consultiva `pg_advisory_xact_lock` ou `INSERT … ON CONFLICT`) para duas leituras simultâneas não criarem dois quadros.
- Posições são inteiros densos 0 a n-1, renumerados na mesma transação, com trava na linha do quadro (`SELECT … FOR UPDATE`) para serializar os movimentos; sem `UNIQUE` no banco (o Prisma não declara restrição deferível e o `migrate diff` acusaria desvio). A garantia é provada por teste de concorrência (CA-8).
- Ids de raia e de cartão inteiros autoincrementais, como o `Todo`. Cartão com `onDelete: Restrict` na raia: o serviço decide o que acontece com os cartões antes de apagar a raia.
- Posição de movimento em índice (0 a n-1) e não "antes de/depois de": o cliente sempre sabe o índice que vê.
- Mensagens no padrão do `todos`: `name é obrigatório e deve ter de 1 a 50 caracteres`; limite: `o quadro aceita no máximo 10 raias`; última raia: `o quadro precisa ter ao menos uma raia`; com cartões: `a raia tem N cartão(ões): escolha outra raia para movê-los`.
- `MAX_DATABASE_ID` e a validação de id seguem `todos.service.ts` (400 para não inteiro positivo, 404 para acima do máximo).
- Trava do quadro: `pg_advisory_xact_lock` em toda transação do Kanban (leitura, criação, renomear, mover, apagar), em vez de `SELECT … FOR UPDATE` na linha do quadro; serve também para criar o quadro sem duplicar. `POST /lanes/:id/move` responde 200 com o quadro (`KanbanBoard`).
- `migracoes.e2e-spec.ts`: o teste antigo do `unaccent` ("CA-6 … migrate diff é vazio") passou a aplicar as migrações posteriores antes do diff, senão o schema novo acusa diferença; expectativas mantidas.
- Contratos já trazem os esquemas de cartão da 04 (`createCardSchema`, `updateCardSchema`, `moveCardSchema`), sem teste nesta spec.
