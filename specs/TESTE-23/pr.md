## Commit

feat(email): envio de e-mail pela API com o Resend (TESTE-23)

Módulo de e-mail com gateway trocável (SDK `resend`), no desenho do gateway da Stripe.
Sem RESEND_API_KEY a API sobe e o envio devolve "não enviado" com um aviso no log, sem segredo.

## PR

TESTE-23: configurar o Resend para envio de e-mail transacional

### O que muda

- Novo módulo `apps/api/src/email/`: `EmailGateway` (abstrato) e `EmailGatewayReal`, que usa o SDK oficial `resend`; nenhuma rota usa ainda.
- `enviar` nunca lança: sem chave, erro do Resend, falha de rede ou mais de 10 s viram `{ enviado: false }` com um aviso sem a chave, o assunto, o corpo nem o destinatário.
- `RESEND_API_KEY` e `EMAIL_FROM` (opcional; padrão `Fluxo <onboarding@resend.dev>`, o remetente de teste do Resend) documentadas no `.env.example` e no `AGENTS.md`.
- Dependência nova `resend` em `apps/api` (aprovada).

### Provas

Provas: 7 de 7 critérios provados, 0 visuais para conferir (7 no total).
Tabela em specs/TESTE-23/evidencias.md. Nenhum teste chama o Resend: o SDK é falso. A entrega real do e-mail (chave válida, remetente aceito) não é provada por teste e fica para o primeiro fluxo que enviar de verdade.

### Suítes

- Rodaram: tipos (contracts e api), tipos-web, lint (contracts, api e web), testes (contracts 63, web 696, api 321; a API rodada duas vezes seguidas)
- Não rodaram: nenhuma. O fluxo não roda `pnpm build` nem Playwright/e2e (decisão do `specs/sdd.json`); o e2e não cobre esta entrega.

### Depois do merge

- Migração: nenhuma
- Variáveis de ambiente: `RESEND_API_KEY` (a chave do Fluxo no Resend, de preferência separada da do NoControle) e, só em produção, `EMAIL_FROM` com um remetente de domínio verificado no Resend (ex.: `Fluxo <nao-responda@seudominio>`). Sem a chave a API sobe e o envio fica desligado.
- Deploy: nenhum; a ordem não importa.

### Decisões

- SDK `resend` em vez de `fetch`, igual ao projeto NoControle; sem `EMAIL_FROM` vale `onboarding@resend.dev` (o card dizia "não enviado"; mudou por decisão do dono). Nada do NoControle (chave, domínio, remetente) é reutilizado.
- O resultado do envio é um objeto (`{ enviado, id }` ou `{ enviado: false, motivo }`) para o card seguinte poder registrar o motivo.
- O log só leva o motivo, o status e o nome do erro; nunca a `message` do Resend nem da exceção.

### Para depois

- O remetente de teste só entrega para o e-mail dono da conta no Resend: para enviar a outras pessoas é preciso verificar um domínio.
- O teste do CA-5 observa só `Logger.warn`.
