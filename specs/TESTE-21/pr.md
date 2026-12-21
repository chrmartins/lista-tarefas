## Commit

feat(assinatura): cobrança mensal com Stripe e modo leitura depois do grátis (TESTE-21)

- Checkout e portal da Stripe; o webhook grava a situação da conta a partir da assinatura atual.
- Conta sem acesso vira modo leitura: a API responde 402 a toda escrita, e o web mostra o aviso e trava os controles.
- Variáveis STRIPE_* e APP_URL na API; sem elas, as rotas de assinatura respondem 503.

## PR

Assinatura mensal com Stripe e modo leitura depois do grátis (TESTE-21)

**O que muda:**
- Depois do mês grátis, a conta paga R$ 9,90/mês no cartão pela Stripe (Checkout e portal do cliente); o Fluxo não vê nem guarda o cartão.
- Conta com grátis vencido ou assinatura encerrada entra em modo leitura: vê tudo, mas não cria, edita, move nem exclui. A API responde 402 a toda escrita.
- O webhook da Stripe grava a situação a partir da assinatura atual, então a ordem dos eventos não importa; evento repetido não grava de novo.
- Menu da conta mostra a situação e os botões Assinar e Gerenciar; `/assinatura` cuida da volta da Stripe.
- Aviso de modo leitura no topo de toda página, com os controles de escrita travados em Tarefas, Mural e Kanban.

**Provas:** 51 critérios não visuais provados nas 5 specs (`specs/TESTE-21/0*/evidencias.md`, com a tabela). Não provado:
- rollback no meio da transação do webhook (o teste troca a transação por erro);
- `test:qa` e `test:telas` da spec 05 não rodados; as 34 mutações da 05 não repetidas depois de refazer o código;
- "CA-4: Nova raia e Novo cartão…" (`quadro-leitura.test.tsx`) passa, mas não tem linha na tabela por causa do " e " no nome.

**Conferir na tela** (localhost, dois temas e 375 px; nenhum dos dois foi conferido):
- `/assinatura?retorno=ok|cancelado` e "Gerenciar assinatura" em destaque quando pendente (spec 04, CA-10);
- aviso de modo leitura e controles travados em `/tarefas`, `/mural` e `/kanban` com conta vencida (spec 05, CA-8).

**Antes de subir:**
- Dev local: parar o `pnpm dev`, rodar `pnpm --filter @lista-tarefas/api exec prisma generate && pnpm dev` (a migração `20261219300000_assinatura` entra sozinha) e Cmd+Shift+R.
- Railway, serviço `api`: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` e `APP_URL`, com as chaves de teste. Sem elas, quem vencer o grátis fica em leitura sem botão de assinar: suba logo após o merge.
- Stripe, modo de teste: produto "Fluxo" e preço de R$ 9,90/mês já criados e portal configurado; falta criar o webhook `https://fluxo.cmts.com.br/api/stripe/webhook` com os seis eventos e a mesma versão de API do código.
- Conferir com o cartão 4242 4242 4242 4242: assinar, ver a situação mudar e cancelar pelo portal.
- O dono marca a própria conta como isento (`UPDATE "User" SET isento = true WHERE email = …`) e só depois as chaves de produção.

**Decisões:**
- Sem `express`: `rawBody: true` no `NestFactory.create` e `req.rawBody` na rota do webhook (pedido do dono).
- Contas de teste comuns continuam nascendo no grátis; só os testes do modo leitura vencem a conta, e só nos bancos de teste.
- `isento` responde situação `ativa`; a tela distingue o texto de `leitura` pela `assinaturaAte`.

**Precisa saber:**
- Quem assina nos 2 últimos dias do grátis paga a primeira cobrança com no mínimo 48 h (piso do `trial_end` na Stripe).
- `rawBody` fica guardado em todas as rotas JSON, não só no webhook.
- A chamada à Stripe dentro da transação do webhook segura uma conexão do pool até 60 s por conta.
- O falso da Stripe existe só no servidor de e2e (`apps/api/test/servidor-e2e.mjs`, `POST /falso/assinaturas`).
- Ao fim das cobranças, a Stripe deve encerrar a assinatura (não marcar `unpaid`), para quem voltar a assinar não ficar com duas.
- Docker Desktop estava parado; o implementador da spec 05 o abriu para o banco de teste.

**Para depois:**
- `apps/e2e/tests/alvos-de-toque.spec.ts`, linha 11: lê `time[datetime]` com `getAttribute`, sem esperar a data existir (já existia na Base).
