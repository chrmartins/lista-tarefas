/sdd TESTE-21 — Assinatura com Stripe: R$ 9,90/mês depois do mês grátis

## Objetivo
Cobrar a assinatura do Fluxo. A conta nasce com 30 dias grátis (`gratisAte`, do TESTE-20). Depois disso, ela custa **R$ 9,90 por mês**, cobrados no cartão pela Stripe. Quando o período grátis acaba sem assinatura, ou quando a assinatura termina, a conta entra em **modo leitura**: a pessoa continua vendo tudo o que é seu, mas não cria, não edita, não move e não exclui nada até assinar. Os dados nunca ficam presos nem são apagados.

O desenho é nosso. A Stripe cuida do cartão e das telas de pagamento; o Fluxo nunca vê nem guarda número de cartão.

## Comportamento esperado

### Situação da conta
A API calcula a situação a partir do banco, sem chamar a Stripe a cada pedido:

| Situação | Quando | Acesso |
|---|---|---|
| `gratis` | `gratisAte` no futuro e sem assinatura | completo |
| `ativa` | assinatura `active` ou `trialing` na Stripe | completo |
| `pendente` | assinatura `past_due` (a Stripe está tentando cobrar de novo) | completo, com aviso |
| `cancelando` | cancelada pela pessoa, mas paga até o fim do período | completo até `assinaturaAte` |
| `leitura` | grátis vencido sem assinatura, ou assinatura encerrada (`canceled`, `unpaid`, `incomplete_expired`) | só leitura |

- `isento` (booleano na conta, falso por padrão) dá acesso completo sem assinatura. Ele só muda por SQL direto no banco, nunca pela API. Serve para a conta do dono.
- Os limites de tempo (`gratisAte`, `assinaturaAte`) são conferidos no servidor, com o relógio do servidor.

### Assinar
- **Onde:** no menu da conta (rodapé da barra lateral e gaveta do celular) e no aviso do modo leitura, um botão "Assinar por R$ 9,90/mês".
- **O que faz:** a API cria uma sessão do **Stripe Checkout** (`mode: subscription`, cartão, preço em BRL) e a tela leva a pessoa para a página da Stripe.
- **Assinar durante o mês grátis não perde os dias que faltam:** a primeira cobrança acontece em `gratisAte`, como período de teste na Stripe (`trial_end`). Fora do período grátis, a cobrança é imediata.
- **Uma conta, um cliente Stripe:** o `stripeCustomerId` é criado uma vez e reaproveitado. Clique duplo ou duas abas não criam dois clientes nem duas assinaturas. Quem já tem assinatura `ativa`, `pendente` ou `cancelando` não vê "Assinar".
- **Volta da Stripe:** quem paga volta para `/assinatura?retorno=ok`. A página mostra "Confirmando pagamento…" e consulta `GET /api/auth/eu` até a situação mudar (o webhook pode chegar depois do redirecionamento). Passados uns 30 segundos sem confirmação, mostra "Ainda não recebemos a confirmação. Ela pode levar alguns minutos." e um link para voltar ao app. Quem desiste na Stripe volta para `/assinatura?retorno=cancelado`, sem erro.

### Gerenciar
- Quem tem assinatura vê "Gerenciar assinatura" no menu. O botão abre o **portal do cliente da Stripe**, onde a pessoa troca o cartão, cancela e vê as faturas. A volta do portal é para `/tarefas`.

### Menu da conta
O texto informativo de hoje ("Grátis até dd/mm") passa a mostrar a situação:
- `gratis`: "Grátis até dd/mm";
- `ativa`: "Assinatura ativa · renova em dd/mm";
- `pendente`: "Pagamento pendente: atualize o cartão", com "Gerenciar assinatura" em destaque;
- `cancelando`: "Assinatura cancelada · acesso até dd/mm";
- `leitura`: "Período grátis encerrado" ou "Assinatura encerrada";
- `isento`: sem texto de cobrança e sem botões de assinatura.

### Modo leitura
- Toda escrita de dados (POST, PATCH, DELETE e as rotas `move`/`restore` em tarefas, mural, projetos, raias e cartões) responde **402** com a mensagem "Assine para voltar a editar". Quem barra é a API, num ponto só (um guard), não cada tela.
- Continuam liberados: leituras, a busca, `/api/auth/*`, sair e as rotas de assinatura.
- Na tela:
  - um aviso fixo no topo do conteúdo, "Seu período grátis acabou. Seus dados estão aqui: assine para voltar a editar.", com o botão "Assinar";
  - os controles de criar, editar, arrastar e excluir ficam desabilitados ou escondidos;
  - se uma escrita escapar e receber 402, a tela mostra a mesma mensagem e desfaz o que tinha mudado na hora, sem erro genérico.
- Quando a assinatura volta a ficar ativa, o acesso volta sem sair e entrar de novo: na próxima leitura de `/api/auth/eu` ou na próxima navegação.

## API e dados
- **Campos novos em `User`:**
  - `stripeCustomerId` (único, opcional);
  - `assinaturaId` (opcional);
  - `assinaturaStatus` (texto da Stripe, opcional);
  - `assinaturaAte` (fim do período pago atual, opcional);
  - `isento` (booleano, falso por padrão).
  Migração com a skill `migracao-prisma`; contas existentes continuam com o grátis que já têm.
- **`GET /api/auth/eu`** passa a devolver `situacao`, `gratisAte`, `assinaturaAte` e `isento`. O cálculo da situação fica numa função pura com teste de cada linha da tabela e das bordas de data.
- **`POST /api/assinatura/checkout`** devolve `{ url }` da sessão do Checkout. Recusa com 409 quem já tem assinatura que dá acesso.
- **`POST /api/assinatura/portal`** devolve `{ url }` do portal do cliente. Responde 409 sem cliente Stripe.
- **`POST /api/stripe/webhook`:**
  - pública (`@Publica()`), mas só aceita evento com **assinatura válida** (`Stripe-Signature` conferida com o segredo do webhook sobre o **corpo cru**, então ative `rawBody` no Nest só para essa rota);
  - evento sem assinatura válida responde 400 e não muda nada;
  - eventos tratados: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid` e `invoice.payment_failed`;
  - **não confia na ordem dos eventos:** a cada um, busca a assinatura atual na Stripe e grava o estado dela;
  - **idempotente:** o id do evento já processado é guardado (tabela `StripeEvent`), e o mesmo evento repetido responde 200 sem gravar de novo;
  - acha a conta pelo `stripeCustomerId` (e pelo `client_reference_id` do Checkout, que leva o id da conta); evento de cliente desconhecido responde 200 e é registrado em log, sem quebrar;
  - o guard do modo leitura, o `SoJsonGuard` e o limite de tentativas não se aplicam a essa rota.
- **O caminho do webhook:** a API é só interna no Railway. A Stripe chama `https://fluxo.cmts.com.br/api/stripe/webhook`, que o rewrite do Next repassa à API. Prove num teste que o corpo chega intacto (byte a byte) depois do rewrite, senão a assinatura não confere. Se não chegar, a proposta diz a alternativa (por exemplo, um domínio público só para essa rota) antes de implementar.
- **Cliente Stripe atrás de uma interface** (`StripeGateway` ou nome parecido), para os testes usarem um falso e nunca chamarem a Stripe de verdade. Use o SDK oficial `stripe`, na versão de API fixada no código.
- **Variáveis novas na API:**
  - `STRIPE_SECRET_KEY`;
  - `STRIPE_WEBHOOK_SECRET`;
  - `STRIPE_PRICE_ID`;
  - `APP_URL` (para as URLs de volta: `http://localhost:3000` no dev, `https://fluxo.cmts.com.br` em produção).

  Sem elas, a API sobe normalmente, e as rotas de assinatura respondem 503 com "Assinatura indisponível no momento". Assim o dev e os testes não precisam de chave. Elas ficam em `.env.example` sem valores, e nenhum agente lê o `.env`.
- Tipos em `@lista-tarefas/contracts` (situação, respostas de checkout e portal), validados com zod.

## Web
- Domínio `domains/conta/` ganha a situação da conta, os botões "Assinar" e "Gerenciar assinatura", o aviso do modo leitura e a página `app/assinatura` (volta da Stripe).
- Os domínios `todos`, `mural` e `kanban` sabem se estão em modo leitura por um hook exportado em `domains/conta/index.ts`, seguindo as regras de `domains/estrutura.test.ts`.
- 402 é tratado num ponto só, no `lib/api-fetch.ts`, como o 401.
- Siga o `DESIGN.md` e acrescente nele as regras do aviso e do modo leitura, cada uma com o porquê.

## Testes (um por critério de aceite)
- **Unitário:** a função da situação, cada linha da tabela, `isento` e as bordas de `gratisAte` e `assinaturaAte`.
- **API (HTTP, com o Stripe falso):**
  - checkout cria o cliente uma vez só, mesmo com dois pedidos ao mesmo tempo, e manda `trial_end` = `gratisAte` dentro do mês grátis;
  - checkout com assinatura que dá acesso: 409;
  - webhook com assinatura inválida: 400 e nada muda; com assinatura válida (gerada com o segredo de teste): muda a situação;
  - o mesmo evento duas vezes grava uma vez só; eventos fora de ordem terminam no estado atual da assinatura;
  - em modo leitura, cada escrita de tarefas, mural, projetos, raias e cartões dá 402 e não grava nada, e as leituras continuam 200;
  - conta `isento` escreve sem assinatura;
  - sem as variáveis da Stripe, as rotas de assinatura dão 503 e o resto da API funciona.
- **Web (Vitest):** os textos do menu em cada situação, o aviso e os controles desabilitados em modo leitura, o 402 desfazendo a mudança, e a página de volta (confirmando, confirmado, demorou, cancelado).
- **E2E (Playwright, sem rede para a Stripe):**
  - conta com o grátis vencido (preparada pela API de teste) vê o aviso, não consegue criar tarefa e vê as que já tinha;
  - "Assinar" leva à URL que o Stripe falso devolveu;
  - celular a 375 px com o aviso.
  O preparo de login do TESTE-20 continua valendo; contas de teste nascem no grátis, então os testes atuais não mudam.

## Passos manuais (registrar no `pr.md`)
1. No painel da Stripe, em **modo de teste** (conta própria do Fluxo, `acct_1UoIbZDOY3Wz7URq`, separada do NoControle): produto "Fluxo" (`prod_VqFk9SxNnXQ2fz`) e preço de R$ 9,90/mês em BRL (`price_1UoZFLDOY3Wz7URq39Kt4hG0`) **já criados** em 2026-12-20; portal do cliente **já configurado** (trocar cartão, ver faturas, cancelar ao fim do período). Falta só criar o webhook para `https://fluxo.cmts.com.br/api/stripe/webhook` com os eventos acima, depois do deploy deste card.
2. No Railway, na `api`: definir `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` (as de teste) e `APP_URL`. O dono faz isso no painel; nenhum agente manuseia as chaves.
3. Conferir em produção, ainda em modo de teste, com o cartão `4242 4242 4242 4242`: assinar, ver a situação mudar, cancelar pelo portal.
4. No banco de produção, marcar a conta do dono como `isento` (`UPDATE "User" SET isento = true WHERE email = …`).
5. Só depois: trocar as chaves para o modo de produção da Stripe.

## Fora deste card
Pix e boleto, cupom e plano anual, nota fiscal, e-mails do Fluxo sobre cobrança (a Stripe manda os recibos), excluir a conta (LGPD), exportar os dados, área de administração e reembolso pelo app.

## Antes de começar
Crie o branch `release/TESTE-21` a partir da `main` atualizada (com o TESTE-20 mergeado).
A produção (Railway, que segue a `main`) aplica a migração no preDeploy. Sem as variáveis da Stripe, nada muda para quem já usa: as contas continuam no grátis até `gratisAte`, mas quando ele vencer a conta entra em modo leitura. Por isso, faça os passos manuais 1 a 4 logo depois do merge.
