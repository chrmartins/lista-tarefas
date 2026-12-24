# Tarefas: TESTE-23

## Mapa

- Tocar: `apps/api/src/email/config.ts`, `apps/api/src/email/email.gateway.ts`, `apps/api/src/email/email.module.ts` (novos); `apps/api/src/app.module.ts`; `.env.example`; `AGENTS.md`.
- Exemplo: `apps/api/src/assinatura/config.ts` (leitura das variáveis, `null` se faltar), `apps/api/src/assinatura/stripe.gateway.ts` (classe abstrata + classe real, SDK trocável) e `apps/api/src/assinatura/assinatura.module.ts` (módulo que exporta o gateway).
- Testes atuais: `apps/api/src/assinatura/stripe.gateway.spec.ts` (padrão: testes da classe real com a rede trocada), `apps/api/test/health.e2e-spec.ts` (padrão: app Nest com `AppModule`).
- Focados: `pnpm --filter @lista-tarefas/api exec vitest run src/email test/email.e2e-spec.ts` (com `POSTGRES_PORT` e `TEST_DATABASE_URL` do ambiente de teste).

## 1. Configuração

- [x] 1.0 Dependência: `pnpm --filter @lista-tarefas/api add resend` (aprovada).
- [x] 1.1 `apps/api/src/email/config.ts`: `lerConfigEmail(env = process.env)` devolve `{ chaveApi, remetente } | null`, com `trim` nas duas; `null` se a chave estiver vazia ou o `EMAIL_FROM` preenchido não casar com `a@b.c` ou `Nome <a@b.c>`; `EMAIL_FROM` ausente ou vazio usa `REMETENTE_PADRAO = 'Fluxo <onboarding@resend.dev>'`.
- [x] 1.2 `.env.example`: acrescentar `RESEND_API_KEY=` e `EMAIL_FROM=` com um comentário curto (sem valor), no estilo do bloco da Stripe.

## 2. Gateway

- [x] 2.1 `apps/api/src/email/email.gateway.ts`: tipos `NovoEmail` (`para`, `assunto`, `texto`, `html`) e `ResultadoEnvio`; classe abstrata `EmailGateway` com `enviar(email): Promise<ResultadoEnvio>`.
- [x] 2.2 `EmailGatewayReal`: sem configuração (sem chave), registra o aviso e devolve `{ enviado: false, motivo: 'sem-configuracao' }` sem criar o SDK. O SDK nasce em `protected criarSdk(chave)`, como no `StripeGatewayReal`, para o teste trocá-lo.
- [x] 2.3 `EmailGatewayReal`: com configuração, `sdk.emails.send({ from, to, subject, text, html })`; `data.id` devolve `{ enviado: true, id }`.
- [x] 2.4 `EmailGatewayReal`: `{ error }` devolvido, exceção e passar de 10 s viram `{ enviado: false, motivo: 'falha' }`; o aviso do `Logger` traz só o motivo, o status e o nome do erro, nunca a chave, o assunto, o corpo, o destinatário nem a `message` do Resend.
- [x] 2.5 `apps/api/src/email/email.module.ts` com o provider `{ provide: EmailGateway, useClass: EmailGatewayReal }` exportado, e `EmailModule` em `imports` do `AppModule`.
- [x] 2.6 `AGENTS.md`: uma linha ao lado das variáveis da Stripe com `RESEND_API_KEY` e `EMAIL_FROM` e o comportamento sem elas.

## 3. Testes

- [x] 3.1 Teste do CA-1: o SDK falso é criado com a chave e `emails.send` recebe `from`, `to`, `subject`, `text` e `html` certos, e o envio devolve o `id` em `apps/api/src/email/email.gateway.spec.ts` › "CA-1: …" — falhou sem a mudança
- [x] 3.2 Teste do CA-2: sem a chave, o SDK não é criado, nada é lançado e o aviso sai no log; sem o `EMAIL_FROM`, o `from` é o remetente padrão em `apps/api/src/email/email.gateway.spec.ts` › "CA-2: …" — falhou sem a mudança
- [x] 3.3 Teste do CA-3: `{ error }` com 401, 429 e 500 vira `enviado: false` sem exceção, com o status e o nome no aviso em `apps/api/src/email/email.gateway.spec.ts` › "CA-3: …" — falhou sem a mudança
- [x] 3.4 Teste do CA-4: `send` que rejeita e `send` que passa de 10 s (relógio falso) viram `enviado: false` sem exceção em `apps/api/src/email/email.gateway.spec.ts` › "CA-4: …" — falhou sem a mudança
- [x] 3.5 Teste do CA-5: nas três falhas, nenhuma mensagem do `Logger` contém a chave, o assunto, o corpo nem o destinatário em `apps/api/src/email/email.gateway.spec.ts` › "CA-5: …" — falhou sem a mudança
- [x] 3.6 Teste do CA-6: tabela de valores (`EMAIL_FROM` sem arroba, `a@b.com`, `Nome <a@b.com>`, espaços nas pontas; `EMAIL_FROM` ausente, vazio e só espaços usam o padrão; chave ausente ou vazia dá `null`) em `apps/api/src/email/config.spec.ts` › "CA-6: …" — falhou sem a mudança
- [x] 3.7 Teste do CA-7: `AppModule` sem as duas variáveis inicia e `GET /api/health` responde 200 em `apps/api/test/email.e2e-spec.ts` › "CA-7: …" — falhou sem a mudança
- [x] 3.8 Ver cada teste novo falhar sem a mudança (escrever antes do código ou desfazer a linha que o faz passar) e marcar `— falhou sem a mudança` na tarefa.
