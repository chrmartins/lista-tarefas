# API e dados dos projetos do Kanban

Card: TESTE-19
Base: 620931f2d09d506592d8e8cc758ffab04b2f8fac

## Contexto

Hoje há um só quadro, achado e criado sob demanda por `lockedBoardId`. O card faz de cada `Board` um projeto com nome, e a API passa a listar, criar, renomear e excluir projetos. A web só muda nas specs 02 e 03; esta spec entrega o servidor, a migração e os contratos, sem tocar na web.

## O que muda

- `schema.prisma`: `Board` ganha `name VarChar(50)` e `createdAt Timestamptz(3) default now()`. Migração `board_project`: acrescenta as colunas com `DEFAULT 'Meu quadro'` nas linhas existentes e remove o default do `name` (o Prisma não tem default no schema), então o quadro atual vira "Meu quadro". Sem quadro no banco, não há projeto.
- `@lista-tarefas/contracts`: `KanbanProject { id, name, laneCount, cardCount }`, `createProjectSchema`, `renameProjectSchema`, `MAX_PROJECT_NAME_LENGTH = 50` e as mensagens (`INVALID_PROJECT_NAME_MESSAGE`, `PROJECT_NAME_TAKEN_MESSAGE = 'Já existe um projeto com esse nome'`, `PROJECT_NOT_FOUND_MESSAGE = 'Projeto não encontrado'`).
- Rotas novas em `KanbanController` (formato de resposta único por rota):
  - `GET /api/kanban/boards` → `KanbanProject[]` por ordem de criação (`createdAt`, depois `id`).
  - `POST /api/kanban/boards` `{ name }` → 201 `KanbanProject`; cria o projeto com as raias "A fazer", "Fazendo" e "Feito" na mesma transação.
  - `GET /api/kanban/boards/:id` → `KanbanBoard` (o que `GET /api/kanban` devolvia).
  - `PATCH /api/kanban/boards/:id` `{ name }` → `KanbanProject`.
  - `DELETE /api/kanban/boards/:id` → 204; apaga cartões, raias e o projeto numa transação (`Card.lane` é `Restrict`).
  - `POST /api/kanban/boards/:boardId/lanes` `{ name }` → `LaneSummary` (substitui `POST /api/kanban/lanes`).
- Ficam como estão, sem o projeto na URL, porque o id de raia e de cartão já é global: `PATCH/DELETE /lanes/:id`, `POST /lanes/:id/move`, `POST /lanes/:laneId/cards`, `PATCH/DELETE /cards/:id`, `POST /cards/:id/move`. O service passa a conferir o projeto: mover cartão para raia de outro projeto e apagar raia com `moveCardsTo` de outro projeto são recusados.
- **Transição (removida na spec 02):** `GET /api/kanban` e `POST /api/kanban/lanes` continuam respondendo como hoje, agindo no primeiro projeto (criando "Meu quadro" com as três raias se não houver nenhum), para a web atual e os testes antigos seguirem verdes até a spec 02 passar a usar `/boards/:id`. Nenhum critério novo depende deles.
- A trava consultiva global continua serializando toda escrita (a unicidade do nome depende dela).

## Fora do escopo

Qualquer mudança na web (spec 02 e 03); mover cartão ou raia entre projetos (recusado); arquivar, reordenar, cor ou ícone; Desfazer da exclusão; índice único no banco para o nome.

## Critérios de aceite

- **CA-1** Dado que existem projetos criados em momentos diferentes, quando `GET /api/kanban/boards`, então volta a lista por ordem de criação com `id`, `name`, `laneCount` e `cardCount` (cartões somados de todas as raias de cada projeto, sem misturar projetos).
- **CA-2** Dado um nome válido (com espaços nas pontas), quando `POST /api/kanban/boards`, então responde 201 com o nome aparado, `laneCount` 3 e `cardCount` 0, e o quadro dele tem as raias "A fazer", "Fazendo" e "Feito", nessa ordem.
- **CA-3** Dado um nome vazio, só espaços, com mais de 50 caracteres ou com NUL, quando cria ou renomeia, então responde 400 com `INVALID_PROJECT_NAME_MESSAGE` e nada muda no banco.
- **CA-4** Dado um projeto "Viagem", quando cria ou renomeia outro para " viagem " (outras maiúsculas, espaços nas pontas), então responde 409 com "Já existe um projeto com esse nome" e nada muda; renomear o projeto para o próprio nome com outra caixa ("VIAGEM") é permitido; nome com `%` ou `_` não casa com outro por curinga.
- **CA-5** Dado um projeto existente, quando `PATCH /api/kanban/boards/:id` com nome novo, então responde `KanbanProject` com o nome aparado e a lista já mostra o novo nome.
- **CA-6** Dado um projeto com raias e cartões e outro projeto, quando `DELETE /api/kanban/boards/:id`, então responde 204, o projeto, as raias e os cartões somem do banco e o outro projeto fica intacto.
- **CA-7** Dado um id de projeto inexistente (ou já excluído), quando lê, renomeia, exclui ou cria raia nele, então responde 404 com "Projeto não encontrado"; id que não é inteiro positivo responde 400.
- **CA-8** Dado `GET /api/kanban/boards/:id`, quando o projeto tem raias e cartões, então devolve só as raias e cartões dele, e `POST /boards/:boardId/lanes` cria a raia no fim desse projeto, com o limite de 10 raias contado por projeto.
- **CA-9** Dado um cartão no projeto A e uma raia do projeto B, quando `POST /cards/:id/move` pede a raia de B, então responde 400 e o cartão não sai do lugar; apagar raia de A com `moveCardsTo` de uma raia de B responde 400 e nada muda.
- **CA-10** Dado o banco com o quadro antigo (uma raia e um cartão), quando a migração `board_project` é aplicada, então o quadro vira o projeto "Meu quadro" com `createdAt` preenchido, as raias e os cartões continuam, e `prisma migrate diff` entre migrações e schema sai vazio.
- **CA-11** Dado que o banco não tem nenhum projeto, quando `GET /api/kanban/boards`, então responde lista vazia e nenhum projeto é criado sozinho (acréscimo).

## Decisões do desenvolvedor
- Spec aprovada com as 7 respostas sugeridas: divisão em 3 specs; rotas /kanban/boards/... para projeto e criar raia (lanes e cards planos); unicidade do nome no service sob a trava consultiva (409); uma migração com DEFAULT 'Meu quadro' removido depois; contador de cartões acompanha criar/apagar/mover; criar projeto não é otimista (só excluir); criar na gaveta do celular fecha a gaveta.

- Cada projeto é um `Board`; nome até 50 caracteres e único sem diferenciar maiúsculas, ignorando espaços nas pontas (card).
- A migração transforma o quadro atual no projeto "Meu quadro", sem perder raias nem cartões (card).
- Exclusão definitiva, sem Desfazer; cartões, raias e projeto saem numa transação (card).
- Criar projeto cria as três raias na mesma transação (card).
- Mover cartão ou raia entre projetos é recusado no servidor (card).

## Decisões tomadas sem consulta

- Rotas: as de projeto ficam em `/kanban/boards/...` e as de raia e cartão continuam planas; o service confere o projeto pelo id da raia. Motivo: ids globais já identificam o projeto, e mudar todas as URLs reescreveria dezenas de testes sem ganho. Só criar raia precisa do `boardId` na URL (a raia ainda não existe).
- Unicidade do nome no service, sob a trava consultiva que já serializa as escritas, e não por índice: o Prisma não representa índice de expressão `lower(name)` e o `migrate diff` acusaria a diferença. Comparação por `lower(name) = lower($1)` em SQL cru: `mode: 'insensitive'` vira ILIKE no Prisma e `%`/`_` virariam curinga (o teste do CA-4 pegou).
- Nome repetido responde 409 (como o limite de raias), nome inválido 400.
- Uma migração só (colunas e dados juntos), com `DEFAULT 'Meu quadro'` usado só para preencher as linhas atuais e depois removido.
- `LaneSummary` e `KanbanBoard` mantêm o formato atual; só `KanbanProject` é novo.
- Banco dos testes: o padrão `localhost:5432` aqui é outro Postgres (financa-postgres); o do projeto está na 5433, então os testes rodaram com `POSTGRES_PORT=5433`.
- `ProjetosService` separado do `KanbanService` (o mapa previa a divisão se passasse de ~250 linhas); as rotas de raia/cartão passaram a só travar, sem criar o quadro padrão; só `GET /kanban` e `POST /kanban/lanes` ainda o criam.
