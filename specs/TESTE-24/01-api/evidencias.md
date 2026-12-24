# Evidências: TESTE-24 · 01-api

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-1: com e-mail cadastrado ou não a resposta é a mesma, e só o cadastrado recebe e-mail" | provado |
| CA-2 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-2: o e-mail leva o link com o token e a validade; no banco só existe o hash" | provado |
| CA-2 | unitário | apps/api/src/email/redefinicao.spec.ts › "CA-2: escapa o nome e o link no HTML" | provado |
| CA-3 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-3: o segundo pedido invalida o primeiro link" | provado |
| CA-4 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-4: token vencido, desconhecido, já usado ou ausente é recusado com a mesma mensagem" | provado |
| CA-5 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-5: redefinir troca a senha, queima o token e encerra só as sessões da conta" | provado |
| CA-6 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-6: senha fora da regra é recusada sem gastar o token" | provado |
| CA-7 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-7: passar do limite por e-mail ou por IP responde 429 e nenhum e-mail novo sai" | provado |
| CA-8 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-8: se o envio falha a resposta é a mesma, e o aviso não leva o token nem o endereço" | provado |
| CA-8 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-8: sem APP_URL o pedido responde igual, não envia e avisa sem segredo" | provado |
| CA-9 | integração | apps/api/test/recuperar-senha.e2e-spec.ts › "CA-9: conta em modo leitura pede e redefine sem estar logada" | provado |
| CA-10 | unitário | packages/contracts/src/conta.test.ts › "CA-10: a senha segue o mínimo e o máximo do cadastro, e o token vazio ou grande demais é recusado" | provado |
| CA-10 | unitário | packages/contracts/src/conta.test.ts › "CA-10: o e-mail é normalizado e validado como no cadastro" | provado |

Notas:
- O CA-10 foi visto falhar sem os schemas. Os testes de rota foram vistos falhar com 8 quebras de propósito no serviço (não invalidar o link anterior, manter as sessões, ignorar a validade nas duas conferências, revelar que a conta não existe, guardar o token em claro, sem limite, token no log); cada uma reprovou o teste do critério certo.
- Ao conferir a validade só na primeira checagem, nenhum teste falha, porque a transação confere de novo: as duas são proteção redundante de propósito, e a quebra das duas juntas foi pega no CA-4.
- O envio é sempre o falso (`EmailFalso`); o texto do e-mail é provado, a entrega real não.
- Foi preciso acrescentar `esqueci-senha` e `redefinir-senha` à lista de rotas públicas do teste `tarefas-por-conta.e2e-spec.ts` (CA-1 do TESTE-20), a trava que só deixa passar sem sessão as rotas previstas.
- Revisão feita pela mesma sessão que implementou, não por um revisor independente.

Veredito: APROVADO
