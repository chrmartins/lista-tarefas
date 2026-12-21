# Webhook da Stripe

Card: TESTE-21
Base: 73c09c39c8f057ca62c1f0d9d13104f04b25b49c

## Contexto

É o webhook que grava a situação no banco. A API é interna no Railway: a Stripe chama `https://fluxo.cmts.com.br/api/stripe/webhook` e o rewrite do Next repassa.

**Prova feita no planejamento (2026-12-19):** `next build` + `next start` (16.4.6) numa cópia, rewrite para um servidor de eco. O corpo chegou byte a byte (SHA-256 igual), com `Stripe-Signature` e `Content-Type` intactos, para JSON formatado com acentos, vazio, binário de 4 KB, 90 KB (também `chunked`) e 1 MB. Com 11 MB o rewrite falha (limite de 10 MB), muito acima de um evento da Stripe. Não é preciso domínio próprio para a API.

## O que muda

- `POST /api/stripe/webhook`, pública, com a assinatura conferida pelo SDK sobre `req.rawBody` (`rawBody: true` na criação do app).
- A cada evento tratado, busca as assinaturas atuais do cliente na Stripe e grava o estado; ids processados em `StripeEvent`.

## Fora do escopo

- Telas (04 e 05). Ver 01.

## Critérios de aceite

- **CA-1** Dado um pedido sem `Stripe-Signature`, com assinatura de outro segredo, velha (fora da tolerância do SDK) ou com o corpo alterado, quando chega ao webhook, então recebe 400 e nada muda
- **CA-2** Dado um evento assinado de cada tipo (`checkout.session.completed`, `customer.subscription.created`, `.updated`, `.deleted`, `invoice.paid`, `invoice.payment_failed`), quando chega, então a conta grava `assinaturaId`, `assinaturaStatus`, `assinaturaAte` e o cancelamento conforme a assinatura atual na Stripe, e `eu` mostra a situação nova
- **CA-3** Dado um evento já processado, quando chega de novo (também ao mesmo tempo), então responde 200 sem gravar de novo
- **CA-4** Dado eventos fora de ordem ou simultâneos (inclusive o `deleted` de uma assinatura antiga depois de uma nova), quando terminam, então a conta fica com o estado atual da assinatura que dá acesso ou, sem nenhuma, da mais recente
- **CA-5** Dado o cancelamento marcado para o fim do período (`cancel_at_period_end` ou `cancel_at`), quando o evento chega, então a situação é `cancelando` com `assinaturaAte` na data do fim; retomada a assinatura, volta a `ativa`
- **CA-6** Dado um evento de cliente desconhecido ou de tipo não tratado, quando chega, então responde 200, registra no log e não muda nada; um `checkout.session.completed` de conta sem o cliente gravado é achado pelo `client_reference_id`
- **CA-7** Dado a Stripe ou o banco falhando durante o processamento, quando o evento chega, então a resposta é de erro, o id não fica registrado e a reentrega grava (acréscimo)
- **CA-8** Dado o webhook sem sessão, sem limite de tentativas e com a conta em `leitura`, quando chegam muitos eventos válidos, então todos são aceitos; sem as variáveis da Stripe, responde 503 e nada muda
- **CA-9** Dado um evento assinado com JSON formatado e acentos, quando enviado pela porta do web (rewrite do Next) à API criada com as opções de `main.ts`, então a assinatura é aceita, ou seja, o corpo chegou byte a byte

## Decisões do desenvolvedor

- Não confiar na ordem, idempotência pela tabela `StripeEvent` e rota fora do guard, do `SoJsonGuard` e do limite (card).
- Sem `express`: `rawBody: true` no `NestFactory.create` e `req.rawBody` na rota (ver 01). Substitui o "só para essa rota" do card.

## Decisões tomadas sem consulta

- Buscar pela lista de assinaturas do cliente (não só pelo id do evento), para a antiga não sobrescrever a nova.
- Trava na linha da conta em volta de "buscar e gravar", senão dois eventos simultâneos podem gravar o estado velho por último.
- O limite do corpo continua o padrão do Nest (100 KB), bem acima dos eventos tratados; nenhum parser é trocado, e sem `rawBody` no pedido a rota responde 400.
- Passos manuais do `pr.md`, além dos do card: na Stripe, encerrar (e não marcar `unpaid`) a assinatura quando as cobranças se esgotarem, para quem voltar a assinar não ficar com duas; criar o webhook na mesma versão de API fixada no código.
- A "Stripe" do servidor de teste dos e2e devolve assinaturas por cliente só depois de um `POST /falso/assinaturas` (controle que existe só em `servidor-e2e.mjs`): devolver sempre uma ativa faria o segundo checkout de qualquer teste dar 409.
- Sem consultar a lista nem gravar: evento de tipo tratado cuja conta não existe, e `invoice`/`subscription` sem cliente, só vão ao log; lista vazia de assinaturas da Stripe não apaga o estado gravado.
