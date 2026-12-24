# API de recuperação de senha: pedir o link por e-mail e redefinir com o token

Card: TESTE-24
Base: dd4694407e0052d61aa565343eedc19caf6d10f8

## Contexto

Quem esquece a senha não tem como voltar. Esta spec entrega só a API (a 1ª de 3 do card): duas rotas públicas, a tabela de tokens e o e-mail de redefinição, que usa o `EmailGateway` do TESTE-23. As telas vêm nas specs 02 e 03.

## O que muda

- `POST /api/auth/esqueci-senha` `{ email }`: responde `204` igual para e-mail cadastrado ou não; se a conta existe, cria um token e dispara o e-mail com o link `APP_URL/redefinir-senha?token=…`.
- `POST /api/auth/redefinir-senha` `{ token, senha }`: com o token válido, troca a senha (argon2, mesmos parâmetros do cadastro), consome o token e encerra todas as sessões da conta; responde `204`.
- Nova tabela `PasswordResetToken` (só o hash do token) e a migração dela.
- Schemas Zod e mensagens novas em `packages/contracts`.
- O texto do e-mail (assunto, texto e HTML) em português, com o link e a validade de 1 hora.
- O `AuthModule` passa a importar o `EmailModule`.

## Insumos

- nenhum — o card não cita arquivo; o visual do e-mail segue o tom do app.

## Mudanças sensíveis

- [config-global] `apps/api/prisma/schema.prisma` e uma migração nova em `apps/api/prisma/migrations/` (tabela `PasswordResetToken`) — motivo: guardar o hash do token, com validade, para uso único — alternativa: guardar o token na tabela `User` (colunas `resetTokenHash` e `resetExpiraEm`), sem tabela nova, mas só cabe um token por conta e mistura o dado da conta com o do pedido (aprovada)
- [fixture] `apps/api/test/support/` (arquivo novo `email-falso.ts`, o `EmailGateway` dos testes, como o `stripe-falso.ts`) — motivo: os testes de rota não podem chamar o Resend — alternativa: trocar o gateway em cada teste, repetindo o código (aprovada)

## Fora do escopo

- As telas `/esqueci-senha` e `/redefinir-senha` e o link em `/entrar` (specs 02 e 03).
- Entrar sozinho depois de redefinir: a pessoa volta ao login.
- E-mail de aviso "sua senha foi alterada", confirmação de e-mail, troca de senha com a conta logada, autenticação em dois fatores.
- Limpar tokens vencidos em segundo plano: eles saem na próxima operação (ver decisões).

## Critérios de aceite

- **CA-1** Dado um e-mail cadastrado e outro inexistente, quando se pede o link para cada um, então as duas respostas têm o mesmo status (204) e o mesmo corpo, e o `EmailGateway` recebe um e-mail só para o cadastrado.
- **CA-2** Dado um pedido de conta cadastrada, quando o e-mail é montado, então ele vai para o endereço da conta, tem assunto em português, e o texto e o HTML levam o link `<APP_URL>/redefinir-senha?token=<token>` e o aviso de que vale 1 hora; o nome da pessoa é escapado no HTML; e no banco só existe o hash do token, nunca o token.
- **CA-3** Dado um pedido de link, quando a mesma conta pede um segundo link, então o token do primeiro deixa de valer (recusado) e o do segundo vale.
- **CA-4** Dado um token expirado (passou 1 hora), um token desconhecido, um token já usado ou um corpo sem token, quando se tenta redefinir, então a resposta é 400 com a mesma mensagem genérica, sem revelar qual foi o motivo.
- **CA-5** Dado um token válido e uma senha válida, quando se redefine, então a resposta é 204, a senha nova entra e a antiga não, o mesmo token usado de novo é recusado, e todas as sessões abertas da conta deixam de valer (o cookie antigo responde 401) sem mexer nas sessões de outras contas.
- **CA-6** Dado um token válido e uma senha curta ou longa demais, quando se redefine, então a resposta é 400 com a mesma mensagem do cadastro e o token continua valendo.
- **CA-7** Dado o limite de pedidos por e-mail e por IP, quando se pedem mais links do que ele permite na janela, então a resposta passa a ser 429 com a mensagem de excesso de tentativas, e nenhum e-mail novo sai.
- **CA-8** Dado que o envio do e-mail falha (o gateway devolve "não enviado"), quando se pede o link de uma conta cadastrada, então a resposta é a mesma 204, sem revelar o erro, e o aviso no log não leva o token nem o endereço.
- **CA-9** Dado uma conta em modo leitura (grátis vencido, sem assinatura), quando ela pede e redefine a senha sem estar logada, então as duas rotas funcionam (não respondem 401 nem 402).
- **CA-10** Dado os schemas novos no pacote de contratos, quando se valida `{ email }` e `{ token, senha }`, então o e-mail é normalizado e validado como no cadastro, a senha segue o mínimo e o máximo do cadastro e o token vazio ou grande demais é recusado.

## Decisões do desenvolvedor

- Token de 1 hora, uso único, só o hash no banco; pedir um novo invalida o anterior; trocar a senha encerra as sessões (card).
- Limite por e-mail e por IP com o `Limitador` que já existe (card).
- Envio pelo módulo do TESTE-23; falha de envio não muda a resposta (card).

## Decisões tomadas sem consulta

- **O pedido não espera o e-mail sair.** O envio roda em segundo plano (não é aguardado), porque esperar até 10 s só para quem tem conta revelaria, pelo tempo da resposta, quais e-mails existem. O gateway nunca lança, então não há erro solto.
- O token é `randomBytes(32)` em base64url; o banco guarda o SHA-256 em hexadecimal (`Char(64)`), como a sessão.
- Os tokens vencidos de uma conta saem quando ela pede um link novo ou redefine a senha; não há rotina de limpeza.
- Redefinir consome o token com um `deleteMany` por hash e validade dentro da transação: se dois pedidos usam o mesmo token ao mesmo tempo, só um vence.
- Os dois pedidos de link e de redefinição validam o corpo com Zod antes de olhar o banco; e-mail em formato inválido responde 400 (`INVALID_EMAIL_MESSAGE`), o que não revela nada sobre contas.
- Limite do pedido: 10 por janela de 1 hora, por e-mail e por IP (o máximo fixo do `Limitador`); cada pedido conta, inclusive os de e-mail inexistente, para o limite também barrar o envio em massa.
- Sem `APP_URL` o link não pode ser montado: o e-mail não sai e o aviso vai ao log, sem derrubar o pedido.
- O token não é limitado por IP na redefinição: 256 bits não se adivinham, e o limite só atrapalharia quem digita certo depois de errar.
