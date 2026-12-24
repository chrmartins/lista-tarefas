# Tarefas: TESTE-24 · 01-api

## Mapa

- Tocar: `packages/contracts/src/conta.ts` e `index.ts` (schemas e mensagens), `apps/api/prisma/schema.prisma` + migração nova, `apps/api/src/auth/auth.service.ts`, `auth.controller.ts`, `auth.module.ts`, `apps/api/src/email/` (texto do e-mail e leitura do `APP_URL`), `apps/api/test/support/email-falso.ts` (novo).
- Exemplo: `apps/api/test/support/stripe-falso.ts` e `apps/api/test/assinatura.e2e-spec.ts` (troca do gateway com `overrideProvider`); `createSession`/`hashToken` em `auth.service.ts` (token e hash); `apps/api/src/assinatura/config.ts` (leitura do `APP_URL`); `apps/api/test/auth.e2e-spec.ts` (limite 429 e cookie).
- Testes atuais: `apps/api/test/auth.e2e-spec.ts`, `modo-leitura.e2e-spec.ts`, `packages/contracts/src/conta.test.ts`.
- Focados: `pnpm --filter @lista-tarefas/contracts test` e `pnpm --filter @lista-tarefas/api exec vitest run test/recuperar-senha.e2e-spec.ts src/email` (com `POSTGRES_PORT` e `TEST_DATABASE_URL` do `estado.json`).

## 1. Contratos

- [x] 1.1 Em `conta.ts`: `esqueciSenhaSchema` (`{ email }`, o mesmo `emailSchema`) e `redefinirSenhaSchema` (`{ token, senha }`; token `string` de 1 a 200 caracteres; `senha` com as mesmas mensagens e limites do cadastro); mensagens `INVALID_RESET_LINK_MESSAGE` ("Este link não vale mais. Peça um novo.") e tipos `EsqueciSenhaInput`, `RedefinirSenhaInput`; exportar no `index.ts`.

## 2. Banco

- [x] 2.1 `schema.prisma`: modelo `PasswordResetToken` (`id`, `tokenHash` `Char(64)` único, `userId` com `onDelete: Cascade`, `expiresAt` `Timestamptz(3)`, `createdAt`; índices em `userId` e `expiresAt`) e a relação em `User`.
- [x] 2.2 Migração `20261224000000_recuperar_senha` gerada pelo Prisma no banco do card (nunca no banco do dono); conferir que o SQL só cria a tabela e os índices.

## 3. API

- [x] 3.1 Texto do e-mail em `apps/api/src/email/redefinicao.ts`: função pura que recebe `nome`, `link` e devolve `{ assunto, texto, html }` (português, 1 hora de validade, nome escapado no HTML).
- [x] 3.2 `AuthService.pedirRedefinicao(body, ip)`: valida o corpo (400 se inválido), conta no `Limitador` (`esqueci:ip:` e `esqueci:email:`, janela de 1 hora), procura a conta; se existe, apaga os tokens dela, cria o novo (`randomBytes(32)` base64url, só o SHA-256 no banco, 1 hora) e dispara `EmailGateway.enviar` sem aguardar, com `APP_URL` ausente = aviso no log e nada enviado; devolve sempre o mesmo resultado.
- [x] 3.3 `AuthService.redefinirSenha(body)`: valida o corpo (400 genérico se faltar token, 400 da senha se a regra falhar, antes de olhar o token); numa transação consome o token (`deleteMany` por hash e validade; contagem 0 = 400 genérico), grava o `argon2` novo e apaga as sessões da conta; apaga também os outros tokens da conta.
- [x] 3.4 `AuthController`: `POST auth/esqueci-senha` e `POST auth/redefinir-senha`, ambos `@Publica()`, `@HttpCode(204)`, `@UseGuards(SoJsonGuard)` e sob `@LivreNoModoLeitura()` (já na classe).
- [x] 3.5 `AuthModule` importa `EmailModule`.

## 4. Testes

- [x] 4.1 `apps/api/test/support/email-falso.ts`: `EmailFalso extends EmailGateway`, guarda os envios e aceita `resultado` para simular "não enviado".
- [x] 4.2 Teste do CA-1 em `apps/api/test/recuperar-senha.e2e-spec.ts` › "CA-1: ..." (mesma resposta; só a conta cadastrada dispara e-mail) — falhou sem a mudança
- [x] 4.3 Teste do CA-2 em `recuperar-senha.e2e-spec.ts` › "CA-2: ..." (destino, assunto, link com `APP_URL`, 1 hora, nome escapado; no banco só o hash) e em `apps/api/src/email/redefinicao.spec.ts` › "CA-2: ..." (texto puro) — falhou sem a mudança
- [x] 4.4 Teste do CA-3 › "CA-3: ..." (segundo pedido invalida o primeiro) — falhou sem a mudança
- [x] 4.5 Teste do CA-4 › "CA-4: ..." (expirado com relógio adiantado no banco, desconhecido, já usado, sem token; mesma mensagem) — falhou sem a mudança
- [x] 4.6 Teste do CA-5 › "CA-5: ..." (senha troca, antiga não entra, token reusado recusado, cookie antigo 401, sessão de outra conta continua) — falhou sem a mudança
- [x] 4.7 Teste do CA-6 › "CA-6: ..." (senha curta e longa: 400 do cadastro; o mesmo token ainda vale) — falhou sem a mudança
- [x] 4.8 Teste do CA-7 › "CA-7: ..." (11º pedido do mesmo e-mail e de outro e-mail pelo mesmo IP: 429, nenhum e-mail novo) — falhou sem a mudança
- [x] 4.9 Teste do CA-8 › "CA-8: ..." (gateway devolve não enviado: 204 igual; aviso no log sem token nem endereço) — falhou sem a mudança
- [x] 4.10 Teste do CA-9 › "CA-9: ..." (conta em modo leitura pede e redefine) — falhou sem a mudança
- [x] 4.11 Teste do CA-10 em `packages/contracts/src/conta.test.ts` › "CA-10: ..." — falhou sem a mudança
