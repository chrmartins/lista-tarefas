# Evidências: TESTE-24 · 03-redefinir-senha

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/conta/redefinir-senha-form.test.tsx › "CA-1: senhas iguais e válidas enviam o token e a senha e levam a /entrar com o aviso" | provado |
| CA-1 | componente | apps/web/src/domains/conta/redefinir-senha-form.test.tsx › "CA-1: /entrar com ?senha=redefinida mostra "Senha alterada" e tira o parâmetro do endereço" | provado |
| CA-1 | componente | apps/web/src/app/conta-paginas.test.tsx › "CA-1: /redefinir-senha mostra as duas senhas" | provado |
| CA-2 | componente | apps/web/src/domains/conta/redefinir-senha-form.test.tsx › "CA-2: senhas %s são recusadas embaixo do campo certo, com foco, sem pedido" | provado |
| CA-3 | componente | apps/web/src/domains/conta/redefinir-senha-form.test.tsx › "CA-3: a recusa 400 mostra "Este link não vale mais" com o link para pedir outro, e mantém o que foi digitado" | provado |
| CA-4 | componente | apps/web/src/domains/conta/redefinir-senha-form.test.tsx › "CA-4: falha %s mostra a mensagem e libera o botão" | provado |
| CA-5 | componente | apps/web/src/domains/conta/redefinir-senha-form.test.tsx › "CA-5: sem token a tela mostra o link inválido, sem formulário e sem chamar a API" | provado |
| CA-6 | componente | apps/web/src/domains/conta/redefinir-senha-form.test.tsx › "CA-6: o token sai do endereço assim que a tela o lê, e o envio ainda o usa" | provado |
| CA-6 | unitário | apps/web/src/domains/conta/use-parametro-unico.test.tsx › "CA-6: no modo estrito (efeito rodado duas vezes) o valor lido continua valendo" | provado |
| CA-7 | unitário | apps/web/src/proxy.test.ts › "CA-7: com cookie, /redefinir-senha com token vai para /tarefas; sem cookie abre" | provado |
| CA-8 (visual) | visual | — | para conferir |

Notas:
- Oito quebras de propósito (token que fica no endereço, leitura sem a trava do modo estrito, confirmação de senha ignorada, envio sem token, destino sem o aviso, sem o link de novo pedido, 400 sem mensagem, aviso sempre aparecendo) foram pegas pelos testes dos critérios certos.
- Um teste meu de modo estrito, feito no formulário, passava mesmo sem a trava; foi trocado pelo teste do hook, que falha sem ela.
- O CA-8 é para você conferir na tela (celular 375 px e desktop; formulário, enviando, erro de campo e link inválido).
- Os testes simulam a API; a chamada real é provada na spec 01.
- Revisão feita pela mesma sessão que implementou, não por um revisor independente.

Veredito: APROVADO
