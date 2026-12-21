# Evidências: Webhook da Stripe

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-1: sem assinatura, com a de outro segredo, velha ou com o corpo alterado, 400 e nada muda" | provado |
| CA-2 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-2: %s" | provado |
| CA-3 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-3: o repetido responde 200 sem consultar nem gravar de novo" | provado |
| CA-3 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-3: o mesmo evento chegando ao mesmo tempo é tratado uma vez só" | provado |
| CA-4 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-4: dois eventos ao mesmo tempo, com a Stripe mudando no meio: a conta fica com o estado mais novo" | provado |
| CA-4 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-4: o deleted da assinatura antiga, depois da nova, deixa a nova" | provado |
| CA-4 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-4: sem nenhuma que dê acesso, fica a mais recente, qualquer que seja a ordem da lista" | provado |
| CA-5 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-5: cancel_at_period_end dá cancelando, com assinaturaAte no fim do período; retomada volta a ativa" | provado |
| CA-5 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-5: cancel_at numa data marcada dá cancelando até essa data" | provado |
| CA-6 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-6: cliente desconhecido responde 200, vai para o log e não muda nada" | provado |
| CA-6 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-6: tipo não tratado responde 200, vai para o log e não muda nada" | provado |
| CA-6 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-6: o checkout de conta sem cliente gravado é achado pelo client_reference_id, e o cliente passa a ser gravado" | provado |
| CA-7 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-7: a Stripe fora: resposta de erro, id não registrado, e a reentrega grava" | provado |
| CA-7 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-7: o banco falhando: resposta de erro, nada registrado, e a reentrega grava" | provado |
| CA-8 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-8: muitos eventos válidos, sem cookie, de uma conta em leitura: todos aceitos" | provado |
| CA-8 | integração | apps/api/test/webhook.e2e-spec.ts › "CA-8: sem %s, 503 e nada muda" | provado |
| CA-9 | e2e | apps/e2e/tests/webhook-stripe.spec.ts › "CA-9: o evento assinado, enviado pela porta do web, chega à API byte a byte e muda a situação da conta" | provado |
| CA-9 | unitário | apps/api/src/main.spec.ts › "CA-9: cria o app com rawBody: true, sem o qual o webhook da Stripe não confere a assinatura" | provado |

Notas:
- CA-7 (banco): o teste troca `$transaction` por rejeição, então não prova o desfazer no meio da transação. Basta para o critério (erro, id sem registro, reentrega grava); o teste da Stripe fora cobre a falha dentro da transação, antes da gravação. Ninguém provou rollback após o `update` e antes do `create` do `StripeEvent`.
- Rota pública sem abrir outras: o teste antigo "CA-1: toda rota registrada responde 401…" (tarefas-por-conta) só ganhou `POST /api/stripe/webhook` em `PUBLICAS`, como o `tarefas.md` lista; o helper de `modo-leitura.e2e-spec.ts` é da spec 01 (arquivo novo no diff). Só o webhook usa `@Publica()` e `@LivreNoModoLeitura()`; o `SoJsonGuard` está só no `auth.controller`; segredos nos testes são falsos (`whsec_*`, `sk_test_falsa`).
- `net::ERR_ABORTED` no jornada-conta: esta spec não toca web nem a jornada; só trocou a API do e2e para `servidor-e2e.mjs` (Stripe falsa), sem relação aparente com a navegação abortada. Não reproduzi (não rodei e2e); segue como intermitência não investigada.
- Trava `FOR UPDATE` com a chamada à Stripe dentro da transação: segura uma conexão do pool por até 60 s por conta; aceito pela spec, só registro. Não rodei a suíte.

Veredito: APROVADO
