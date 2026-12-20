## Mapa
- Tocar: `apps/api/prisma/{schema.prisma,migrations/}`, `apps/api/src/auth/` (novo), `src/{app.module,configure-app}.ts`, `packages/contracts/src/{conta.ts,index.ts}`, `apps/api/scripts/test-db.mjs`, `apps/api/test/{auth.e2e-spec.ts,migracoes.e2e-spec.ts,support/db.ts}`, `apps/e2e/tests/limite-ip.spec.ts`.
- Exemplo: `apps/api/src/notes/` (service com validação zod, transação, trava); `notes.e2e-spec.ts`; skills `api-nest` e `migracao-prisma`.
- Testes atuais: `test/*.e2e-spec.ts` (não mudam nesta spec).
- Focados: `POSTGRES_PORT=5433 pnpm --filter @lista-tarefas/api test`. Não compile a API com o `pnpm dev` do dono no ar (derruba a porta 3001).

## 1. Contrato e banco

- [x] 1.1 `conta.ts` nos contracts: esquemas de cadastro e login, tipo `Conta`, mensagens e o nome do cookie; publicar no `index.ts`, com testes dos limites
- [x] 1.2 Modelos `User` (e-mail único, `senhaHash`, `createdAt`, `gratisAte`) e `Session` (`tokenHash` único, `userId` com cascade, `expiresAt`, `lastUsedAt`); gerar a migração, `prisma generate` e aplicar no banco de desenvolvimento
- [x] 1.3 Teste em `migracoes.e2e-spec.ts`: a migração mantém as linhas existentes e o `migrate diff` sai vazio
- [x] 1.4 `test-db.mjs`: esvaziar `User` e `Session` no preparo do `e2e` e expor o reset para os testes HTTP

## 2. Endpoints

- [x] 2.1 `auth/`: service, controller e guard de sessão (usado só em `eu` e `sair`; vira global na spec 04), com o usuário da sessão disponível ao controller
- [x] 2.2 Cadastro e login com argon2id, cookie e limpeza de sessões vencidas; P2002 vira 409
- [x] 2.3 Limitador em memória (relógio controlável no teste) e `auth/ip-do-cliente.ts`, o único lugar que lê o IP
- [x] 2.4 `helmet` no `configureApp` e `no-store` nas rotas de auth
- [x] 2.5 Teste do CA-1: cadastro grava dados normalizados, `gratisAte` e hash argon2id — falhou sem a mudança
- [x] 2.6 Teste do CA-2: atributos do cookie, `Secure` em produção e só o hash do token no banco — falhou sem a mudança
- [x] 2.7 Teste do CA-3: cada campo inválido e os limites exatos aceitos — falhou sem a mudança
- [x] 2.8 Teste do CA-4: repetido com caixa e espaços, e dois cadastros em paralelo — falhou sem a mudança
- [x] 2.9 Teste do CA-5: entrar e `eu` — falhou sem a mudança
- [x] 2.10 Teste do CA-6: três falhas com corpo igual e verificação também sem conta — falhou sem a mudança
- [x] 2.11 Teste do CA-7: corpos e logger sem senha nem hash, cabeçalhos do `helmet` e `no-store` — falhou sem a mudança
- [x] 2.12 Teste do CA-8: 401, cookie apagado e sessões vencidas removidas — falhou sem a mudança
- [x] 2.13 Teste do CA-9: renovação depois de 1 hora e nada gravado antes disso — falhou sem a mudança
- [x] 2.14 Teste do CA-10: sair apaga a sessão e o token deixa de valer — falhou sem a mudança
- [x] 2.15 Teste do CA-11: 429 por e-mail e por IP, senha certa recusada até o fim da janela, recusadas sem estendê-la, login certo zerando o e-mail, cadastro e liberação — falhou sem a mudança
- [x] 2.16 Teste do CA-12: unitário da função e HTTP com começo forjado diferente a cada pedido (dá 429) e finais diferentes (não dá) — falhou sem a mudança
- [x] 2.17 Teste do CA-12: e2e pelo endereço da web, provando que o rewrite do Next repassa o cabeçalho — falhou sem a mudança

## 3. Ajuste: login CSRF

- [x] 3.1 Teste do CA-2: cadastro e login recusam urlencoded, multipart, `text/plain` e pedido sem tipo, sem cookie, conta, sessão nem contagem no limite — falhou sem a mudança
- [x] 3.2 `auth/so-json.guard.ts` em cadastro e entrar: 415 para o que não é `application/json`
