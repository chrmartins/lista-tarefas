# Evidências: TESTE-23

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | unitário | apps/api/src/email/email.gateway.spec.ts › "CA-1: cria o SDK com a chave, envia from, to, subject, text e html e devolve o id" | provado |
| CA-2 | unitário | apps/api/src/email/email.gateway.spec.ts › "CA-2: sem a chave não cria o SDK, não lança e registra o aviso" | provado |
| CA-2 | unitário | apps/api/src/email/email.gateway.spec.ts › "CA-2: sem EMAIL_FROM o envio sai com o remetente padrão do Fluxo" | provado |
| CA-3 | unitário | apps/api/src/email/email.gateway.spec.ts › "CA-3: erro %i (%s) devolvido pelo SDK" | provado |
| CA-4 | unitário | apps/api/src/email/email.gateway.spec.ts › "CA-4: exceção do SDK (rede) vira" | provado |
| CA-4 | unitário | apps/api/src/email/email.gateway.spec.ts › "CA-4: passar de 10 s sem resposta vira" | provado |
| CA-5 | unitário | apps/api/src/email/email.gateway.spec.ts › "CA-5: em nenhuma falha o aviso carrega a chave, o assunto, o corpo nem o destinatário" | provado |
| CA-6 | unitário | apps/api/src/email/config.spec.ts › "CA-6: EMAIL_FROM %j é aceito como %j" | provado |
| CA-6 | unitário | apps/api/src/email/config.spec.ts › "CA-6: EMAIL_FROM mal formado %j vale como configuração ausente" | provado |
| CA-6 | unitário | apps/api/src/email/config.spec.ts › "CA-6: EMAIL_FROM ausente ou vazio (%j) usa o remetente padrão" | provado |
| CA-6 | unitário | apps/api/src/email/config.spec.ts › "CA-6: chave ausente ou vazia (%j) vale como configuração ausente" | provado |
| CA-7 | integração | apps/api/test/email.e2e-spec.ts › "CA-7: sobe sem RESEND_API_KEY nem EMAIL_FROM, responde 200 em /api/health e registra o gateway de e-mail" | provado |

Notas:
- Cada teste foi visto falhar: primeiro sem os módulos (importação quebrada) e depois com cinco quebras de propósito no código (log com a `message` do Resend, sem tempo limite, sem remetente padrão, exceção propagada, log com a `message` da exceção); cada quebra reprovou o teste do critério certo.
- O SDK é sempre falso: nenhum teste chama o Resend. O formato da resposta (`{ data, error }`, `error.statusCode`, `error.name`) é conferido pelo typecheck contra os tipos do pacote `resend` 6.51.2, não por uma chamada real.
- CA-5 observa só `Logger.warn`; se um dia o gateway passar a logar com outro nível, o teste não vê. Hoje só `warn` é usado.
- A entrega real do e-mail (chave válida, remetente aceito pelo Resend) não é provada por teste: depende da chave do dono e fica para a primeira vez que um fluxo enviar de verdade (TESTE-24).
- Esta revisão foi feita pela mesma sessão que implementou, não por um revisor independente.

Veredito: APROVADO
