# Assinar e gerenciar: Checkout e portal da Stripe na API

Card: TESTE-21
Base: 73c09c39c8f057ca62c1f0d9d13104f04b25b49c

## Contexto

A pessoa assina e gerencia a assinatura nas telas da Stripe; o Fluxo nunca vê número de cartão.

## O que muda

- Dependência `stripe` (SDK oficial), com `apiVersion` fixada no código.
- `StripeGateway` (interface/classe injetável) com tudo que vai à rede: criar cliente, listar assinaturas do cliente, listar/expirar sessões de Checkout abertas, criar Checkout, criar portal.
- `POST /api/assinatura/checkout` e `POST /api/assinatura/portal`, devolvendo `{ url }` (tipos em contracts com zod).
- Variáveis `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID`, `APP_URL`, sem valores no `.env.example`.
- E2E: a API sobe por um arranque de teste que troca o gateway por um falso, sem rede.

## Fora do escopo

- Webhook (03) e telas (04 e 05). Ver 01.

## Critérios de aceite

- **CA-1** Dado uma conta no grátis com mais de 48 h pela frente, quando pede o checkout, então recebe `{ url }` de uma sessão `mode: subscription`, com cartão, o preço de `STRIPE_PRICE_ID`, `trial_end` igual a `gratisAte`, `client_reference_id` com o id da conta, volta em `APP_URL/assinatura?retorno=ok` e desistência em `?retorno=cancelado`
- **CA-2** Dado o grátis terminando em menos de 48 h (mínimo que a Stripe aceita para `trial_end`), quando pede o checkout, então `trial_end` vai para 48 h e 5 min à frente: a pessoa não perde dias (acréscimo)
- **CA-3** Dado o grátis vencido, quando pede o checkout, então a sessão vai sem `trial_end` (cobrança imediata)
- **CA-4** Dado uma conta sem cliente Stripe, quando pede o checkout duas vezes ao mesmo tempo e depois mais uma, então só um cliente é criado e gravado, e só a sessão mais nova fica aberta (as anteriores são expiradas)
- **CA-5** Dado uma assinatura que dá acesso (`ativa`, `pendente` ou `cancelando`), no banco ou já na Stripe sem o webhook ter chegado, quando pede o checkout, então recebe 409 e nenhuma sessão é criada
- **CA-6** Dado uma conta com cliente Stripe, quando pede o portal, então recebe `{ url }` com volta para `APP_URL/tarefas`; sem cliente, 409
- **CA-7** Dado a API sem alguma das quatro variáveis, quando sobe e recebe checkout ou portal, então responde 503 "Assinatura indisponível no momento" e o resto da API funciona
- **CA-8** Dado uma conta em `leitura`, quando pede checkout ou portal, então não recebe 402; sem sessão, recebe 401
- **CA-9** Dado a Stripe fora do ar ou recusando o pedido, quando pede checkout ou portal, então recebe 503 "Assinatura indisponível no momento", o motivo vai para o log e uma nova tentativa funciona (acréscimo)

## Decisões do desenvolvedor

- SDK oficial `stripe`, gateway trocável e nenhum teste chamando a Stripe (card).
- Ver 01 (aprovação e ajustes).

## Decisões tomadas sem consulta

- Duas abas: trava por linha da conta (`SELECT ... FOR UPDATE`) em volta da criação, mais chave de idempotência no cliente, e expiração das sessões abertas antes de criar outra.
- Mensagens dos 409: "Você já tem uma assinatura" e "Não há assinatura para gerenciar".
- Cliente Stripe criado com nome, e-mail e `metadata.contaId`.
- E2E: `apps/api/test/servidor-e2e.mjs` sobe o `dist` com `overrideProvider(StripeGateway)` (mesmo `configureApp` e mesmas opções de criação do `main.ts`, incluindo `rawBody: true`); o código de produção não ganha variável de "modo falso". O falso é sem estado: cliente `cus_falso_<id da conta>`, URL `https://checkout.stripe.test/c?cliente=<cliente>`, portal `https://portal.stripe.test/p?cliente=<cliente>`.
- `checkout` e `portal` respondem 200 (não 201): como `entrar`, não criam um recurso do Fluxo, devolvem um endereço.
- O SDK instalado (stripe 23.4, `apiVersion` `2026-12-16.endive`) não aceita mais `payment_method_types`: o cartão vai por `allowed_payment_method_types: ['card']`. A chave de idempotência do cliente é `fluxo-cliente-<id da conta>`.
- `trial_end` usa 48 h e 5 min como piso também entre 48 h e 48 h 5 min de grátis (a Stripe recusaria depois da demora do pedido); `isento` também recebe 409 no checkout (já tem acesso).
- Provas do que só a classe real faz (modo, cartão, preço, `subscription_data` só com teste): `stripe.gateway.spec.ts`, com o SDK trocado por espiões. O servidor de e2e (`servidor-e2e.mjs`) recebe valores de mentira das quatro variáveis pelo `playwright.config.ts`.
