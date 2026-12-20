## Mapa
- Tocar: `apps/api/prisma/{schema.prisma,migrations/}`, `src/auth/` (guard global por `APP_GUARD` com `useExisting`, para o teste poder substituir; `@Publica()`; herança), `src/health/`, `src/todos/`, `apps/api/test/`, `AGENTS.md`, `apps/e2e/tests/jornada-conta.spec.ts`.
- Exemplo: `todos.service.ts` (todo `where` e o SQL da busca ganham `userId`); migrações temporárias em `migracoes.e2e-spec.ts`.
- Testes atuais: `test/{todos,persistencia,kanban,kanban-cartoes,projetos,notes,banco-indisponivel}.e2e-spec.ts` e `src/todos/todos.service.spec.ts` (passa o `userId`).
- Focados: `POSTGRES_PORT=5433 pnpm --filter @lista-tarefas/api test`; `POSTGRES_PORT=5433 pnpm test:e2e jornada`.

## 1. Guard

- [x] 1.1 `test/support/auth.ts`: criar conta e injetar o cookie no app de teste; ajustar só o preparo dos testes HTTP antigos
- [x] 1.2 Guard global e `@Publica()` em health, cadastro e entrar
- [x] 1.3 Teste do CA-1: percorre todas as rotas registradas sem cookie — falhou sem a mudança
- [x] 1.4 Teste do CA-8: banco fora com cookie dá 503 sem apagar o cookie — falhou sem a mudança

## 2. Tarefas por conta

- [x] 2.1 Migração `Todo.userId` com o preenchimento pela conta mais antiga (`20261219100000_todo_user`); `generate` e `migrate deploy` no desenvolvimento ficam com o dono (o banco tem dados reais; gerar o cliente no repositório reiniciaria o `pnpm dev` antes da coluna existir)
- [x] 2.2 Teste do CA-7: banco antigo sem conta e com duas contas, e `migrate diff` vazio — falhou sem a mudança
- [x] 2.3 Service e controller filtram pelo usuário da sessão
- [x] 2.4 Herança no cadastro, na mesma transação, sob trava
- [x] 2.5 Teste do CA-2: isolamento na lista e na criação — falhou sem a mudança
- [x] 2.6 Teste do CA-3: busca e total — falhou sem a mudança
- [x] 2.7 Teste do CA-4: editar, excluir e restaurar tarefa alheia — falhou sem a mudança
- [x] 2.8 Teste do CA-5: conta nova vazia — falhou sem a mudança
- [x] 2.9 Teste do CA-6: herança, segunda conta, cadastro que falha (gatilho no banco de teste) e dois primeiros cadastros — falhou sem a mudança
- [x] 2.10 Jornada e2e: segunda conta não vê a tarefa da primeira (CA-9) — falhou sem a mudança
- [x] 2.11 `AGENTS.md`: rota nova nasce protegida e todo service recebe o usuário da sessão
