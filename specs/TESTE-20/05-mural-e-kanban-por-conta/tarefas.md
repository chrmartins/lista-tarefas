## Mapa
- Tocar: `apps/api/prisma/{schema.prisma,migrations/}`, `src/notes/`, `src/kanban/` (services e controllers), `src/auth/` (herança), `apps/api/test/`, `apps/e2e/tests/jornada-conta.spec.ts`.
- Exemplo: o que a spec 04 fez em `todos/`. Cuidado: `notes.service.ts` `restore` e `maxZ` leem sem filtro; `deleteLane` hoje dá 400 para raia de outro projeto (mantém para projeto da mesma conta, 404 para conta alheia).
- Testes atuais: `test/{notes,kanban,kanban-cartoes,projetos,migracoes}.e2e-spec.ts` (criam via API; devem passar só com o preparo da 04).
- Focados: `POSTGRES_PORT=5433 pnpm --filter @lista-tarefas/api test`; `POSTGRES_PORT=5433 pnpm test:e2e jornada`.

## 1. Banco

- [x] 1.1 Migração `Note.userId` e `Board.userId`, índices e preenchimento pela conta mais antiga; `generate` e aplicação só nos bancos de teste (o de desenvolvimento tem dados do dono: ele aplica com `pnpm --filter @lista-tarefas/api exec prisma generate && pnpm dev`)
- [x] 1.2 Teste do CA-8: banco antigo sem conta e com conta, e `migrate diff` vazio — falhou sem a mudança
- [x] 1.3 Herança de recados e projetos no cadastro
- [x] 1.4 Teste do CA-7: primeira e segunda conta — falhou sem a mudança

## 2. Mural

- [x] 2.1 `NotesService` filtra tudo pela conta
- [x] 2.2 Teste do CA-1: listas, posições e camada independentes — falhou sem a mudança
- [x] 2.3 Teste do CA-2: cada operação em recado alheio — falhou sem a mudança

## 3. Kanban

- [x] 3.1 `ProjetosService` e `KanbanService` conferem o dono pelo projeto em toda leitura e escrita
- [x] 3.2 Teste do CA-3: nomes repetidos entre contas e na mesma conta — falhou sem a mudança
- [x] 3.3 Teste do CA-4: projeto alheio — falhou sem a mudança
- [x] 3.4 Teste do CA-5: cada operação em raia e cartão alheios — falhou sem a mudança
- [x] 3.5 Teste do CA-6: id alheio no corpo e em `moveCardsTo` — falhou sem a mudança

## 4. Jornada

- [x] 4.1 Jornada e2e: a primeira conta cria um projeto e um recado; a segunda vê os dois vazios (CA-9)
