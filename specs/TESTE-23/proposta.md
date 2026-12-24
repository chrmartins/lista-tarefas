# Envio de e-mail pela API com o Resend, sem tela e sem efeito quando não configurado

Card: TESTE-23
Base: d474c000ee0b6fb334476902d2c6e7a8fbb69f90

## Contexto

A API não envia e-mail. O próximo card (recuperação de senha) precisa mandar um link por e-mail. Este card cria só a infraestrutura: um módulo de e-mail com o Resend, no mesmo desenho do gateway da Stripe (`apps/api/src/assinatura`), que nenhuma rota usa ainda. Sem as variáveis de ambiente a API sobe do mesmo jeito, e o envio vira "não enviado" com um aviso no log.

## O que muda

- Novo módulo `apps/api/src/email/`: `config.ts` (lê `RESEND_API_KEY` e `EMAIL_FROM`), `email.gateway.ts` (a classe abstrata `EmailGateway` e a `EmailGatewayReal`, que usa o SDK oficial `resend`) e `email.module.ts` (exporta o gateway).
- `AppModule` passa a importar o `EmailModule`.
- `apps/api/package.json` e `pnpm-lock.yaml` ganham a dependência `resend`.
- `.env.example` documenta `RESEND_API_KEY` e `EMAIL_FROM`, sem valor.
- `AGENTS.md` ganha uma linha com as duas variáveis.

## Insumos

- nenhum — a documentação do Resend é pública e não muda o escopo.

## Mudanças sensíveis

- [dependencia] `resend` (SDK oficial, em `apps/api`) — motivo: é o que o projeto NoControle já usa (`resend-java`) e traz tipos e o tratamento de erro do Resend — alternativa: chamar a API HTTP com `fetch`, sem dependência (aprovada)
- [config-global] `.env.example`: acrescentar `RESEND_API_KEY=` e `EMAIL_FROM=` (sem valor) — motivo: documentar as duas variáveis, como já é feito com as da Stripe — alternativa: documentar só no `AGENTS.md`, o que esconde a variável de quem copia o `.env.example` (aprovada)

## Fora do escopo

- Qualquer tela e qualquer rota nova.
- Fila ou reenvio automático, template de e-mail, anexos, vários destinatários.
- Domínio e DNS no painel do Resend, criação da chave, definição das variáveis no deploy.
- Usar o envio em algum fluxo (é o card seguinte).

## Critérios de aceite

- **CA-1** Dado `RESEND_API_KEY` e `EMAIL_FROM` válidos, quando se envia um e-mail com destinatário, assunto, texto e HTML, então o SDK do Resend é criado com a chave e `emails.send` é chamado uma vez com `from`, `to`, `subject`, `text` e `html` iguais aos pedidos, e o envio devolve `enviado: true` com o `id` que o Resend respondeu.
- **CA-2** Dado que falta `RESEND_API_KEY`, quando se envia um e-mail, então o envio devolve `enviado: false` sem chamar o Resend e sem lançar exceção, e registra um aviso no log. Dado que só falta `EMAIL_FROM`, então o envio usa o remetente padrão `Fluxo <onboarding@resend.dev>` (o de teste do Resend, como no NoControle).
- **CA-3** Dado que o Resend devolve erro (o SDK responde `{ error }` com 401 chave inválida, 429 limite, 500), quando se envia um e-mail, então o envio devolve `enviado: false` sem lançar exceção e registra um aviso com o status e o nome do erro.
- **CA-4** Dado que a chamada ao Resend lança exceção (rede) ou passa de 10 s, quando se envia um e-mail, então o envio devolve `enviado: false` sem lançar exceção e registra um aviso.
- **CA-5** Dado qualquer falha de envio (CA-2, CA-3, CA-4), quando o aviso é escrito no log, então ele não contém a chave da API, o assunto, o corpo nem o destinatário.
- **CA-6** Dado um `EMAIL_FROM` mal formado ou uma chave vazia, quando a configuração é lida, então ela vale como ausente (`null`); `EMAIL_FROM` no formato `a@b.com` ou `Nome <a@b.com>` é aceito, com espaços nas pontas removidos; `EMAIL_FROM` ausente, vazio ou em branco usa o remetente padrão.
- **CA-7** Dado que nenhuma das duas variáveis está definida, quando a API inicia, então ela sobe normalmente e `GET /api/health` responde 200.

## Decisões do desenvolvedor

- Usar o SDK `resend`, como o NoControle ("faça igual ao NoControle"): dependência aprovada.
- Sem `EMAIL_FROM`, usar o remetente padrão `onboarding@resend.dev`, como o NoControle (muda o card, que dizia "não enviado"; o CA-2 reflete isso).
- Aprovada a mudança no `.env.example`.
- O produto se chama **Fluxo**: o remetente padrão leva esse nome. Nada do NoControle é reutilizado (remetente, chave ou domínio); o Fluxo tem a própria chave e o próprio remetente no Resend, a criar pelo dono (ver `Depois do merge`).

## Decisões tomadas sem consulta

- O resultado do envio é um objeto (`{ enviado: true, id }` ou `{ enviado: false, motivo }`), não um booleano: quem chama no card seguinte pode registrar o motivo sem ler o log. Os motivos são `sem-configuracao` e `falha`.
- O tempo limite é de 10 s (a chamada ao SDK corre contra um temporizador), para um Resend lento não segurar a requisição de quem pediu o e-mail; o SDK não tem opção de tempo.
- O SDK não lança em erro de API: devolve `{ data, error }`. O gateway trata os dois caminhos (erro devolvido e exceção) como falha.
- `EMAIL_FROM` é validado de forma simples (`a@b.c` ou `Nome <a@b.c>`), sem tentar cobrir toda a RFC 5322; o Resend recusa o que passar errado e isso cai em CA-3. O remetente padrão é um texto fixo no código, não uma variável.
- O aviso de log usa só o `Logger` do Nest e traz apenas o motivo, o status e o nome do erro, nunca a `message` do Resend (ela pode citar o destinatário).
