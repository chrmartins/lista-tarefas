# Situação da conta e modo leitura na API

Card: TESTE-21
Base: 73c09c39c8f057ca62c1f0d9d13104f04b25b49c

## Contexto

O Fluxo passa a custar R$ 9,90/mês depois do mês grátis. Antes de falar com a Stripe, a API precisa saber a situação de cada conta a partir do banco e barrar as escritas de quem está em modo leitura.

## O que muda

- Migração única do card: `User` ganha `stripeCustomerId` (único), `assinaturaId`, `assinaturaStatus`, `assinaturaAte`, `assinaturaCancelada` (falso) e `isento` (falso); tabela nova `StripeEvent` (`id` texto como chave, `tipo`, `createdAt`), usada na 03.
- Função pura da situação (`gratis`, `ativa`, `pendente`, `cancelando`, `leitura`) e `Conta` com `situacao`, `assinaturaAte` e `isento`.
- Um guard global, depois do `SessaoGuard`, responde 402 "Assine para voltar a editar" às escritas em modo leitura.

## Fora do escopo

- Stripe (02 e 03) e telas (04 e 05).
- Do card inteiro: Pix, boleto, cupom, plano anual, nota fiscal, e-mails de cobrança, excluir conta, exportar dados, área de administração, reembolso.

## Critérios de aceite

- **CA-1** Dado cada linha da tabela do card (grátis no futuro sem assinatura; `active`/`trialing`; `past_due`; cancelada e paga até o fim; grátis vencido ou `canceled`/`unpaid`/`incomplete_expired`), quando a situação é calculada, então sai `gratis`, `ativa`, `pendente`, `cancelando` e `leitura`, nessa ordem, e só `leitura` não escreve
- **CA-2** Dado o instante exato de `gratisAte` (sem assinatura) ou de `assinaturaAte` (assinatura cancelada), quando a situação é calculada com o relógio do servidor, então é `leitura`, e um milissegundo antes ainda dá acesso
- **CA-3** Dado um status fora da tabela (`incomplete`, `paused`) ou uma assinatura encerrada com o grátis ainda no futuro, quando a situação é calculada, então é `gratis` enquanto `gratisAte` não passou e `leitura` depois (acréscimo)
- **CA-4** Dado uma conta `isento`, quando a situação é calculada ou ela escreve com o grátis vencido e sem assinatura, então é `ativa` com `isento: true` e a escrita funciona
- **CA-5** Dado uma conta qualquer, quando chama cadastro, entrar ou `GET /api/auth/eu`, então a resposta traz `situacao`, `gratisAte`, `assinaturaAte` (ou `null`) e `isento`, e um `isento` ou `situacao` mandado no corpo é ignorado
- **CA-6** Dado uma conta em `leitura`, quando chama qualquer rota de escrita (POST, PATCH, DELETE, `move`, `restore`) de tarefas, mural, projetos, raias e cartões, então recebe 402 com "Assine para voltar a editar" e nada muda no banco
- **CA-7** Dado uma conta em `leitura`, quando lê (tarefas, busca, mural, projetos, quadro), consulta `eu` ou sai, então recebe a resposta normal
- **CA-8** Dado uma conta `gratis`, `ativa`, `pendente` ou `cancelando` antes de `assinaturaAte`, quando escreve, então funciona; e a `cancelando` passa a receber 402 quando `assinaturaAte` passa, sem nenhum webhook
- **CA-9** Dado um banco com contas anteriores, quando a migração roda, então `gratisAte` e os dados continuam iguais, `isento` e `assinaturaCancelada` ficam falsos e os campos da Stripe ficam vazios

## Decisões do desenvolvedor

- Os valores da tabela, os textos e os campos do card mandam (card).
- "Aprovado com as 10 respostas sugeridas, com dois ajustes:"
  1. Menos de 48 h de grátis: a primeira cobrança vai para 48 h à frente (02).
  2. Modo leitura: desabilitar criar, concluir e importância; esconder ⋯, lixeira, "Editar" e a alça (05).
  3. Cartão e recado abrem só para ler (05).
  4. Botão do aviso com o preço: "Assinar por R$ 9,90/mês" (05).
  5. Assinatura encerrada: "Sua assinatura acabou. Seus dados estão aqui: assine para voltar a editar." (05).
  6. `pendente` tem aviso no topo com "Gerenciar assinatura" (04).
  7. O aviso fica preso abaixo do cabeçalho ao rolar (05).
  8. Página de volta sem cabeçalho nem menu, sem redirecionar sozinha, com "Voltar ao app" para `/tarefas` (04).
  9. Textos "Assinatura confirmada." e "Assinatura não concluída. Nada foi cobrado." (04).
  10. Assinatura encerrada com o grátis no futuro mantém o acesso como `gratis` (01).
- "1. A conta comum de preparo dos testes (API e e2e) continua nascendo no grátis, como hoje; só os testes do modo leitura criam conta vencida. Liste no tarefas.md cada expectativa atual que muda e o motivo."
- "2. Não adicione o express: use rawBody: true no NestFactory.create e req.rawBody na rota do webhook. Se for mesmo necessário, explique antes de instalar."

## Decisões tomadas sem consulta

- `assinaturaCancelada` é um campo além dos do card: sem ele o banco não distingue `ativa` de `cancelando`.
- `isento` devolve `situacao: ativa` (a tabela não tem valor próprio); a tela olha `isento` primeiro.
- `assinaturaAte` só bloqueia em `cancelando`: renovação com webhook atrasado não trava quem paga.
- O guard nega por padrão todo método que não seja GET/HEAD/OPTIONS; `auth`, `assinatura` e rotas públicas se declaram livres, então rota de escrita nova já nasce barrada.
- Preparo: `test/support/auth.ts` hoje cria a conta com `gratisAte` = agora (já venceria com o guard); passa a gravar 30 dias à frente no `create` e no `update`. O e2e (`tests/conta.ts`) já cadastra pela API, no grátis, e não muda.
- `past_due` cancelada continua `pendente` (o período não está pago); cancelada com `assinaturaAte` vencida cai na regra do grátis, como a encerrada.
- A tela distingue os dois textos de `leitura` por `assinaturaAte`: preenchido = "Assinatura encerrada"; `null` = "Período grátis encerrado". A conta que teve assinatura mantém a data.
