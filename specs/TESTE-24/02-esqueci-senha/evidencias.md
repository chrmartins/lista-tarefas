# Evidências: TESTE-24 · 02-esqueci-senha

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/conta/esqueci-senha-form.test.tsx › "CA-1: /entrar tem o link" | provado |
| CA-2 | componente | apps/web/src/domains/conta/esqueci-senha-form.test.tsx › "CA-2: um e-mail válido envia o JSON normalizado e troca o formulário pela confirmação" | provado |
| CA-2 | componente | apps/web/src/domains/conta/esqueci-senha-form.test.tsx › "CA-2: o botão fica desabilitado durante o pedido e um segundo clique não envia de novo" | provado |
| CA-2 | componente | apps/web/src/app/conta-paginas.test.tsx › "CA-2: /esqueci-senha mostra o campo E-mail" | provado |
| CA-3 | componente | apps/web/src/domains/conta/esqueci-senha-form.test.tsx › "CA-3: o e-mail %j é recusado embaixo do campo, com foco, sem pedido" | provado |
| CA-4 | componente | apps/web/src/domains/conta/esqueci-senha-form.test.tsx › "CA-4: o limite (429) mostra a mensagem no formulário, mantém o e-mail e libera o botão" | provado |
| CA-5 | componente | apps/web/src/domains/conta/esqueci-senha-form.test.tsx › "CA-5: falha de %s mostra" | provado |
| CA-6 | unitário | apps/web/src/proxy.test.ts › "CA-6: com cookie, /esqueci-senha e /redefinir-senha vão para /tarefas" | provado |
| CA-7 (visual) | visual | — | para conferir |

Notas:
- Cinco quebras de propósito (sem o link, navegar em vez de confirmar, sem o tratamento do 429, tela fora de `TELAS_DE_CONTA`, tela com moldura) foram pegas pelos testes dos critérios certos.
- O CA-7 não tem teste: é para você conferir na tela (celular 375 px e desktop; estados inicial, enviando, confirmação e erro).
- Os testes simulam a API; a chamada real é provada na spec 01.
- Revisão feita pela mesma sessão que implementou, não por um revisor independente.

Veredito: APROVADO
