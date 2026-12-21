## Mapa
- Tocar: novos `apps/api/src/assinatura/{assinatura.module,controller,service,stripe.gateway,config}.ts`; `app.module.ts`; `apps/api/package.json`; `packages/contracts/src/assinatura.ts`; `.env.example`; `apps/api/test/servidor-e2e.mjs`; `apps/e2e/playwright.config.ts` (comando e variáveis da API).
- Exemplo: módulo e service como `src/auth/`; trava de transação em `src/auth/heranca.ts`.
- Testes atuais: `test/auth.e2e-spec.ts` (montagem do app); `test/tarefas-por-conta.e2e-spec.ts` enumera as rotas (checkout e portal exigem sessão).
- Stripe: conferir nos tipos instalados os parâmetros de `checkout.sessions.create` e onde fica `current_period_end` (nas versões novas é no item da assinatura). Criar o cliente do SDK só quando houver chave.
- Focados: `POSTGRES_PORT=5433 pnpm --filter @lista-tarefas/api test`.

## Expectativas atuais que mudam
- `apps/api/test/modo-leitura.e2e-spec.ts › CA-6` (a lista de rotas de escrita registradas): passa a ignorar também `/api/assinatura/*`, além de `/api/auth/*`. Motivo: `checkout` e `portal` são POST e ficam livres no modo leitura (CA-8); a conferência continua exigindo que toda outra escrita nova entre na lista.
- Preparo: o `playwright.config.ts` passa a subir a API pelo `servidor-e2e.mjs`; a conta do e2e (`tests/conta.ts`) continua no grátis.

## 1. Base
- [x] 1.1 Instalar `stripe`; contratos `urlDeAssinaturaSchema` e mensagens; variáveis no `.env.example`
- [x] 1.2 `StripeGateway` (real) e falso dos testes, com contagem das chamadas

## 2. Rotas
- [x] 2.1 `checkout` e `portal` no service, livres no modo leitura, 503 sem variáveis e na falha da Stripe
- [x] 2.2 Teste do CA-1: parâmetros da sessão dentro do grátis — falhou sem a mudança
- [x] 2.3 Teste do CA-2: menos de 48 h — falhou sem a mudança
- [x] 2.4 Teste do CA-3: grátis vencido sem `trial_end` — falhou sem a mudança
- [x] 2.5 Teste do CA-4: dois pedidos simultâneos, um cliente, uma sessão aberta — falhou sem a mudança
- [x] 2.6 Teste do CA-5: 409 pelo banco e pela Stripe — falhou sem a mudança
- [x] 2.7 Teste do CA-6: portal e 409 — falhou sem a mudança
- [x] 2.8 Teste do CA-7: sem variáveis, 503 e tarefas funcionando — falhou sem a mudança
- [x] 2.9 Teste do CA-8: conta em leitura passa; sem sessão 401 — falhou sem a mudança
- [x] 2.10 Teste do CA-9: falha do gateway vira 503 e a tentativa seguinte funciona — falhou sem a mudança

## 3. E2E
- [x] 3.1 `servidor-e2e.mjs` com o falso e `playwright.config.ts` usando-o; a suíte atual passa igual

## 4. Revisão 1
- [x] 4.1 Isento no checkout: o código ignora `isento` (`assinatura.service.ts`, `dandoAcesso` força `isento: false`), mas "Decisões tomadas sem consulta" diz que isento recebe 409. Faça o código cumprir a decisão (isento: 409 "Você já tem uma assinatura") ou corrija a decisão para o que o código faz, e registre o motivo.
- [x] 4.2 Teste do CA-5: conta com `isento: true` e sem assinatura pede o checkout e recebe o resultado decidido em 4.1 (409 e nenhuma sessão, ou 200); precisa falhar sem a mudança. — falhou sem a mudança
