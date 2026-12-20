# Evidências: telas de cadastro e de entrada

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/app/conta-paginas.test.tsx › "CA-1: /cadastro mostra a marca, os campos, o botão, o preço e o link, sem cabeçalho nem barra lateral" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-conta.spec.ts › "Jornada: conta" › "CA-2: cria a conta com Enter e cai em /tarefas, já logada" | provado |
| CA-2 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-2: um cadastro válido envia o JSON normalizado e abre /tarefas" | provado |
| CA-3 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-3: %s mostra a mensagem ligada ao campo, leva o foco a ele e não faz pedido" | provado |
| CA-3 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-3: com tudo vazio, cada campo mostra o seu erro e o foco vai ao primeiro inválido" | provado |
| CA-3 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-3: campos vazios em /entrar pedem o e-mail e a senha, sem pedido" | provado |
| CA-4 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-4: e-mail já usado mostra a mensagem no campo E-mail, com o link para /entrar" | provado |
| CA-5 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-5: \"Mostrar senha\" mostra o texto, vira \"Ocultar senha\" e não envia" | provado |
| CA-6 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-6: com o envio em andamento o botão fica desabilitado, e clique duplo ou Enter fazem um pedido só" | provado |
| CA-6 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-6: a página restaurada pelo \"voltar\" depois do envio libera o botão" | provado |
| CA-6 | e2e | apps/e2e/tests/layout-conta.spec.ts › "CA-6: no tema ${colorScheme}, o botão enviando parece desabilitado e continua legível" | provado |
| CA-7 | componente | apps/web/src/app/conta-paginas.test.tsx › "CA-7: /entrar mostra os campos E-mail e Senha, o botão \"Entrar\" e o link \"Criar conta\", sem a moldura do app" | provado |
| CA-7 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-7: a combinação certa envia o JSON e abre /tarefas" | provado |
| CA-8 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-8: o 401 mostra \"E-mail ou senha incorretos\" no formulário, sem apontar campo, e mantém o e-mail" | provado |
| CA-9 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-9: o 429 mostra \"Muitas tentativas\" e libera o botão" | provado |
| CA-10 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-10: %s mostra a falha, mantém os campos e o botão volta a funcionar" | provado |
| CA-11 | e2e | apps/e2e/tests/layout-conta.spec.ts › "CA-11: a 375 px as duas telas cabem sem rolagem lateral e o cadastro se completa" | provado |
| CA-12 | visual | localhost: /cadastro e /entrar, nos temas claro e escuro, no desktop e no celular | conferir |

## Notas

- A suíte não foi rodada de novo: vale o resultado do implementador; esta revisão leu o código e os testes.
- O login certo pela tela (CA-7) só é provado com a API simulada; não há e2e de entrar com conta real nesta spec.
- A conferência de `/api/auth/eu` na jornada não foi vista falhar; pela leitura, sem o cookie da sessão a rota responde 401 e o passo quebraria.

Veredito: APROVADO
