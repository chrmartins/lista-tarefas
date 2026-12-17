## Mapa
- Tocar: `apps/api/prisma/schema.prisma`, nova migração `apps/api/prisma/migrations/<data>_board_project/`, `apps/api/src/kanban/kanban.service.ts` e `kanban.controller.ts` (se passar de ~250 linhas, separe `projetos.service.ts` no módulo), `packages/contracts/src/kanban.ts` e `index.ts`.
- Exemplo: migração `20261215032833_mural` e o teste `CA-9` de `apps/api/test/migracoes.e2e-spec.ts` (aplica migrações anteriores, insere, aplica a nova); transação com trava em `kanban.service.ts` (`BOARD_LOCK_KEY`).
- Testes atuais: `apps/api/test/kanban.e2e-spec.ts`, `kanban-cartoes.e2e-spec.ts`, `migracoes.e2e-spec.ts`, `packages/contracts/src/kanban.test.ts`. Os dois primeiros continuam usando `GET /api/kanban` (rota de transição) e devem passar sem mudar; `migracoes.e2e-spec.ts` ganha o teste novo e o `CA-12`/`CA-9` antigos precisam do `migrate diff` com a migração nova no fim (veja o comentário "Migrações posteriores").
- Skill: `.github/skills/migracao-prisma` (gerar, `prisma generate`, `migrate deploy` no banco de dev ao fim e dizer ao desenvolvedor que não é feito pelos testes).
- Focados: `pnpm --filter @lista-tarefas/api exec vitest run test/projetos.e2e-spec.ts test/kanban.e2e-spec.ts test/migracoes.e2e-spec.ts` (rode `pnpm db:up` antes); `pnpm --filter @lista-tarefas/contracts test`.

## 1. Contratos e schema
- [x] 1.1 Contratos: `KanbanProject`, `createProjectSchema`, `renameProjectSchema` (aparar, 1 a 50, sem NUL), `MAX_PROJECT_NAME_LENGTH` e as três mensagens; exporte por `index.ts`.
- [x] 1.2 Teste do CA-3: esquema de nome de projeto recusa vazio, só espaços, 51 caracteres e NUL, e apara as pontas (`packages/contracts/src/kanban.test.ts`). — falhou sem a mudança
- [x] 1.3 `schema.prisma`: `Board.name`, `Board.createdAt`, `Lane`/`Card` iguais.
- [x] 1.4 Teste do CA-10 (escrito antes da migração, vê falhar): banco temporário `_test`, aplica as migrações anteriores, insere `Board`, `Lane` e `Card`, aplica `board_project`, confere nome "Meu quadro", `createdAt` não nulo e raia e cartão intactos; e `migrate diff` com saída 0. — falhou sem a mudança
- [x] 1.5 Migração `board_project` (SQL conferido: colunas com default, depois `ALTER COLUMN "name" DROP DEFAULT`), `prisma generate` e conferir o cliente.
- [x] 1.6 Ajuste os testes de migração antigos que comparam o schema final para incluir a migração nova.

## 2. Serviço e rotas
- [x] 2.1 Serviço: `listProjects` (contagens por `_count`/`groupBy` na mesma transação), `createProject` (3 raias na transação), `renameProject`, `deleteProject` (cartões → raias → projeto), `getBoardOf(id)`; unicidade do nome sob a trava (`mode: 'insensitive'`, excluindo o próprio id); `parseId` + `MAX_DATABASE_ID`.
- [x] 2.2 `createLane` com `boardId`; limite de raias por projeto.
- [x] 2.3 `moveCard` e `deleteLane` recusam raia de outro projeto (400).
- [x] 2.4 Controller com as rotas `/kanban/boards...`; manter `GET /kanban` e `POST /kanban/lanes` como transição (comentário no código dizendo que a spec 02 remove).
- [x] 2.5 Teste do CA-1: lista por ordem de criação com contagens corretas e sem misturar projetos (`apps/api/test/projetos.e2e-spec.ts`). — falhou sem a mudança
- [x] 2.6 Teste do CA-2: criar devolve 201, nome aparado, 3 raias e quadro com as três raias na ordem. — falhou sem a mudança
- [x] 2.7 Teste do CA-3: nome vazio, só espaços, longo e com NUL recusados ao criar e ao renomear, banco intacto. — falhou sem a mudança
- [x] 2.8 Teste do CA-4: repetido com outra caixa/espaços recusado (409, texto exato) ao criar e renomear; renomear só a caixa é permitido; `%` e `_` não casam por curinga; dois POSTs simultâneos do mesmo nome criam um só. — falhou sem a mudança
- [x] 2.9 Teste do CA-5: renomear devolve `KanbanProject` e a lista mostra o nome novo. — falhou sem a mudança
- [x] 2.10 Teste do CA-6: excluir apaga projeto, raias e cartões e preserva o outro projeto. — falhou sem a mudança
- [x] 2.11 Teste do CA-7: 404 para id inexistente e já excluído em ler, renomear, excluir e criar raia; 400 para id inválido. — falhou sem a mudança
- [x] 2.12 Teste do CA-8: o quadro traz só as raias e cartões do projeto; a raia criada entra no fim; limite de 10 por projeto (um projeto cheio não impede outro). — falhou sem a mudança
- [x] 2.13 Teste do CA-9: mover cartão para raia de outro projeto e apagar raia com `moveCardsTo` de outro projeto dão 400 sem mudar nada. — falhou sem a mudança
- [x] 2.14 Teste do CA-11: sem projetos a lista vem vazia e continua vazia depois de chamá-la. — falhou sem a mudança

## Passo manual do desenvolvedor (fora das tarefas)
Aplicar a migração no banco de desenvolvimento: `pnpm --filter @lista-tarefas/api exec prisma migrate deploy` e conferir com `prisma migrate status`. Os testes usam bancos próprios e não fazem isso. O resumo final avisa.
