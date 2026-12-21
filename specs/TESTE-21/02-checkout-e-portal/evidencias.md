# Evidências

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-1: no grátis com mais de 48 h pela frente, o checkout vai com trial_end igual a gratisAte e as voltas do app" | provado |
| CA-1 | unitário | apps/api/src/assinatura/stripe.gateway.spec.ts › "CA-1: a sessão é de assinatura, só com cartão, o preço da configuração, o cliente, a conta e as voltas" | provado |
| CA-2 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-2: com menos de 48 h de grátis, o trial_end vai para 48 h e 5 min à frente" | provado |
| CA-3 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-3: com o grátis vencido, a sessão vai sem trial_end" | provado |
| CA-3 | unitário | apps/api/src/assinatura/stripe.gateway.spec.ts › "CA-3: sem trial_end a sessão não leva subscription_data (cobrança imediata)" | provado |
| CA-4 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-4: dois pedidos ao mesmo tempo e mais um depois criam um cliente só e deixam só a sessão mais nova aberta" | provado |
| CA-5 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-5: no banco: %s" | provado |
| CA-5 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-5: na Stripe, sem o webhook ter chegado: %s" | provado |
| CA-5 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-5: conta isenta, sem assinatura, também recebe 409 e nenhuma sessão" | provado |
| CA-5 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-5: assinatura encerrada na Stripe não impede assinar de novo" | provado |
| CA-6 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-6: o portal vai com a volta para /tarefas; sem cliente Stripe, 409" | provado |
| CA-6 | unitário | apps/api/src/assinatura/stripe.gateway.spec.ts › "CA-6: o portal leva o cliente e a volta" | provado |
| CA-7 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-7: sem %s" | provado |
| CA-8 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-8: a conta em leitura pede checkout e portal sem receber 402; sem sessão, 401" | provado |
| CA-9 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-9: no checkout, em %s" | provado |
| CA-9 | integração | apps/api/test/assinatura.e2e-spec.ts › "CA-9: no portal" | provado |
| CA-9 | unitário | apps/api/src/assinatura/stripe.gateway.spec.ts › "CA-9: sessão sem URL é falha" | provado |

Notas:
- Lido, não rodado de novo (a suíte verde veio do implementador). Um cliente Stripe só (trava FOR UPDATE + chave de idempotência), 409 antes de qualquer sessão, 503 sem variáveis e nenhuma chave real no código (grep por sk_/whsec_ só acha valores de mentira nos testes e no playwright.config.ts).
- Rodada 2: a decisão "isento recebe 409" agora está no código e provada pelo teste da conta isenta.
- Sem tela nesta spec: sem jornada e sem comparação com a base.

Veredito: APROVADO
