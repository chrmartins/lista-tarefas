## Mapa
- Tocar: `apps/api/src/assinatura/` (controller e service do webhook, gateway), `src/configure-app.ts` (exporta as opções de criação, `{ rawBody: true }`), `src/main.ts`, `test/servidor-e2e.mjs`, `scripts/test-db.mjs` (`truncateContas` também esvazia `StripeEvent`), `test/tarefas-por-conta.e2e-spec.ts`, `apps/e2e/tests/webhook-stripe.spec.ts`.
- Corpo cru: `RawBodyRequest<Request>` de `@nestjs/common`; `createNestApplication(opções)` em todo arranque que chama o webhook. Sem `express` e sem mexer nos parsers; se isso não bastar, explicar antes de instalar.
- Exemplo: rota pública com `@Publica()` (`auth.controller.ts`); filtro de banco fora já devolve 503.
- Assinatura nos testes: `Stripe.webhooks.generateTestHeaderString` com o segredo de teste; a conferência usa o SDK de verdade (não entra no falso).
- E2E: o falso do `servidor-e2e.mjs` responde à lista de `cus_falso_<id>` com uma assinatura ativa; o segredo vem do `playwright.config.ts`.
- Focados: `POSTGRES_PORT=5433 pnpm --filter @lista-tarefas/api test`; `POSTGRES_PORT=5433 WEB_PORT=3100 API_PORT=3101 pnpm test:e2e webhook-stripe` (compilar numa cópia).

## Expectativas atuais que mudam
- `apps/api/test/tarefas-por-conta.e2e-spec.ts`, "CA-1: toda rota registrada responde 401 sem sessão válida, menos health, cadastro e entrar": `PUBLICAS` ganha `POST /api/stripe/webhook` e o nome do teste passa a citar o webhook. Motivo: a rota é pública por desenho (a Stripe não tem sessão; quem autentica é a assinatura).

- `apps/api/test/webhook.e2e-spec.ts` (CA-1 a CA-8) e `apps/e2e/tests/webhook-stripe.spec.ts` (CA-9); o `servidor-e2e.mjs` ganhou o controle `/falso/assinaturas` (só do servidor de teste) e o falso do Vitest, `consultas` e `atrasoDasConsultas`.
- `apps/api/test/modo-leitura.e2e-spec.ts`, helper `rotasDeEscrita` (CA-6): também tira `/api/stripe/` da lista de escritas que o modo leitura barra. Motivo: o webhook não tem sessão, então o guard não o barra (grava a situação de qualquer conta, inclusive em leitura; é o CA-8).

## 1. Rota
- [x] 1.1 `rawBody: true` em `main.ts` e no `servidor-e2e.mjs` (já vinham da 01/02); a rota confere a assinatura sobre `req.rawBody`
- [x] 1.2 Teste do CA-1: recusas de assinatura — falhou sem a mudança
- [x] 1.3 Sincronização por cliente com trava e `StripeEvent`

## 2. Comportamento
- [x] 2.1 Teste do CA-2: cada tipo de evento grava o estado — falhou sem a mudança
- [x] 2.2 Teste do CA-3: repetido e simultâneo — falhou sem a mudança
- [x] 2.3 Teste do CA-4: fora de ordem, simultâneos e assinatura antiga — falhou sem a mudança
- [x] 2.4 Teste do CA-5: cancelando e retomada — falhou sem a mudança
- [x] 2.5 Teste do CA-6: desconhecido, tipo ignorado e `client_reference_id` — falhou sem a mudança
- [x] 2.6 Teste do CA-7: falha não registra o id e a reentrega grava — falhou sem a mudança
- [x] 2.7 Teste do CA-8: muitos eventos sem sessão; sem variáveis 503 — falhou sem a mudança
- [x] 2.8 Teste do CA-9: e2e que envia o evento assinado pela porta do web — falhou sem a mudança
- [x] 2.9 Teste do CA-9: `src/main.spec.ts` confere que `main.ts` cria o app com `rawBody: true` (o e2e sobe pelo `servidor-e2e.mjs`, não pelo `main.ts`) — falhou sem a mudança
