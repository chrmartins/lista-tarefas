---
name: migracao-prisma
description: Como mudar o banco com uma migração Prisma neste projeto (coluna, índice, extensão), provar que ela não perde dados e aplicá-la no banco de desenvolvimento. Use sempre que um card mexer em apps/api/prisma/schema.prisma ou criar SQL de migração.
---

# Migração Prisma

Vem de TESTE-8 (PostgreSQL com Prisma), TESTE-10 (`deletedAt`) e TESTE-11
(extensão `unaccent`). Para o resto do Prisma (service, `PrismaService`, 503),
veja a skill `api-nest`.

## Passo a passo

1. Mude `apps/api/prisma/schema.prisma`.
2. Gere a migração com um nome que diz o que muda:
   `pnpm --filter @lista-tarefas/api exec prisma migrate dev --name todo_deleted_at`.
   Ela vai para `apps/api/prisma/migrations/<data>_<nome>/migration.sql`.
   Confira o SQL gerado: só o que a spec pede, sem `DROP` inesperado.
3. **Regere o cliente:** `pnpm --filter @lista-tarefas/api exec prisma generate`.
   O `migrate dev --name` nem sempre regera o `src/generated/prisma` (ignorado
   pelo git); confira se o campo novo aparece em
   `apps/api/src/generated/prisma/models/Todo.ts`.
4. O que o Prisma não escreve sozinho (extensão, índice especial) entra à mão
   no `migration.sql`, de forma que rodar de novo não quebre:
   `CREATE EXTENSION IF NOT EXISTS unaccent;`.
5. Escreva o teste da migração em `apps/api/test/migracoes.e2e-spec.ts`
   (abaixo) e rode `pnpm --filter @lista-tarefas/api exec vitest run test/migracoes.e2e-spec.ts`.
6. **Aplique no banco de desenvolvimento** antes de dizer que está pronto:
   `pnpm --filter @lista-tarefas/api exec prisma migrate deploy`. Os testes usam
   bancos próprios (`lista_tarefas_test`, `lista_tarefas_e2e`, preparados por
   `scripts/test-db.mjs`), então a migração nova não chega ao banco de
   desenvolvimento sozinha. No TESTE-11, tudo passou nos testes e a busca deu
   500 no localhost por isso. Para ver o que falta: `prisma migrate status`.

## O teste da migração

Dois testes por migração, no padrão do arquivo atual:

- **Não perde dados:** crie um banco temporário com nome terminado em `_test`
  (`withDatabase(testDatabaseUrl('test'), \`lista_tarefas_migracoes_x_${Date.now()}_test\`)`),
  aplique as migrações **anteriores** lendo os `migration.sql` em ordem,
  insira uma linha, aplique a migração nova e confira que a linha continua
  visível. Apague o banco no `finally` (`DROP DATABASE … WITH (FORCE)`).
- **Schema e migrações batem:** `prisma migrate diff --from-config-datasource
  --to-schema prisma/schema.prisma --exit-code` precisa sair com código 0.

O teste prova algo só se falhar sem a migração: rode-o antes de escrever o
`migration.sql` (ou com ele vazio) e veja quebrar.

## Evite

- Editar uma migração que já foi para a `main`: crie outra.
- `prisma db push` ou `migrate reset` no banco de desenvolvimento: apagam ou
  pulam o histórico. Use `migrate dev` (gerar) e `migrate deploy` (aplicar).
- Testar contra o banco de desenvolvimento: os helpers de
  `scripts/test-db.mjs` recusam qualquer banco que não termine em `_test` ou
  `_e2e`, e assim deve continuar.
- Ler o `.env` para copiar a URL: ela vem de `prisma.config.ts`
  (`DATABASE_URL`).
- Coluna nova obrigatória sem padrão numa tabela com dados: a migração falha
  nas linhas existentes. Use `NULL` permitido ou um `DEFAULT`. Se o schema não
  deve ter o padrão (o Prisma não o representa como queremos), o `DEFAULT` só
  preenche as linhas atuais: no mesmo `migration.sql`, `ALTER COLUMN … DROP
  DEFAULT` depois do `ADD COLUMN` (ex.: `20261216000000_board_project`, que
  transforma o quadro atual em "Meu quadro"). O `migrate diff` tem de sair vazio.
- Card que troca uma rota por outra em duas specs (TESTE-19): a rota antiga
  fica na primeira, para ela passar sozinha, e sai na segunda, quando a web já
  usa a nova.
- Migração que falha no meio fica marcada como falhada (P3009) no banco de
  teste, e o `migrate deploy` seguinte não roda. Apague só o banco de teste
  (`DROP DATABASE` de `lista_tarefas_test` ou `lista_tarefas_e2e`, nunca o de
  desenvolvimento) e rode o preparo de novo (`pnpm db:test:prepare <test|e2e>`):
  ele recria o banco e reaplica tudo. `scripts/test-db.mjs` só repassa a saída
  do Prisma no erro.
- Pasta de migração criada vazia antes da primeira execução dos testes fica
  registrada como aplicada no `lista_tarefas_test` (TESTE-20): apague esse
  banco de teste e rode o preparo de novo, como no P3009.
- Coluna de dono numa tabela com dados (TESTE-20): `userId` entrou como
  opcional (`Int?`) porque o banco do dono tinha linhas e nenhuma conta. A
  primeira conta criada herda as linhas sem dono, na mesma transação do
  cadastro. Tornar `NOT NULL` vira card próprio, depois dessa herança.
