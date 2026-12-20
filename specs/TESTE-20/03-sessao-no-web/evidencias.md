# Evidências: Páginas protegidas, menu da conta e sair

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | e2e | apps/e2e/tests/sessao.spec.ts › "CA-1: sem sessão, ${rota} vai para /entrar lembrando a página" | provado |
| CA-1 | unitário | apps/web/src/proxy.test.ts › "CA-1: sem cookie, %s vai para /entrar lembrando a página" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-conta.spec.ts › "Jornada: conta" › "CA-2: pede o Mural, passa pelo cadastro e volta, entra e cai no Mural" | provado |
| CA-2 | e2e | apps/e2e/tests/sessao.spec.ts › "CA-2: quem vem de uma página protegida e cria a conta volta para ela" | provado |
| CA-2 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-2: no formulário de $tela, depois de enviar abre a página pedida" | provado |
| CA-3 | unitário | apps/web/src/lib/retorno.test.ts › "CA-3: recusa %j e vai para /tarefas" | provado |
| CA-3 | componente | apps/web/src/domains/conta/formularios.test.tsx › "CA-3: no formulário de $tela, um destino de fora vai para /tarefas" | provado |
| CA-4 | e2e | apps/e2e/tests/sessao.spec.ts › "CA-4: logada, /entrar e /cadastro vão para /tarefas" | provado |
| CA-4 | unitário | apps/web/src/proxy.test.ts › "CA-4: com cookie, /entrar e /cadastro vão para /tarefas e o app abre" | provado |
| CA-5 | componente | apps/web/src/app/sessao-vencida.test.tsx › "CA-5: um 401 em %s leva a /entrar uma vez, lembrando a página, sem mensagem de erro" | provado |
| CA-5 | componente | apps/web/src/app/sessao-vencida.test.tsx › "CA-5: com vários pedidos recusados juntos (app inteiro), a tela navega uma vez só" | provado |
| CA-5 | componente | apps/web/src/app/sessao-vencida.test.tsx › "CA-5: o 401 do login não navega e a resposta chega a quem pediu" | provado |
| CA-5 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-5: nenhum arquivo de domains/ chama fetch direto (só o apiFetch trata o 401)" | provado |
| CA-6 | e2e | apps/e2e/tests/sessao.spec.ts › "CA-6: com um cookie que não vale, o app e /entrar terminam no formulário" | provado |
| CA-6 | e2e | apps/e2e/tests/sessao.spec.ts › "CA-5, CA-6: a sessão encerrada por fora leva a /entrar na próxima chamada" | provado |
| CA-7 | e2e | apps/e2e/tests/jornada-conta.spec.ts › "Jornada: conta" › "CA-7: recarrega a página e continua logada" | provado |
| CA-8 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-8: %s mostra o nome e, no menu, \"Sair\" e o texto do prazo" | provado |
| CA-8 | e2e | apps/e2e/tests/layout-menu-da-conta.spec.ts › "CA-8: o menu da conta abre para cima, inteiro e clicável" | provado |
| CA-8 | e2e | apps/e2e/tests/layout-menu-da-conta.spec.ts › "CA-8: na gaveta o menu abre inteiro, com alvos de 44 px, e o Esc fecha só o menu" | provado |
| CA-9 | e2e | apps/e2e/tests/jornada-conta.spec.ts › "Jornada: conta" › "CA-9: passa pelo Mural, sai pelo menu e o \"voltar\" não mostra os dados" | provado |
| CA-9 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-9: \"Sair\" encerra a sessão no servidor e troca a página por /entrar" | provado |
| CA-9 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-9: a página trazida de volta pelo cache do navegador carrega de novo" | provado |
| CA-10 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-10: enquanto envia, \"Sair\" fica desabilitado e não repete o pedido" | provado |
| CA-10 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-10: na falha de %s a pessoa continua no app, com a mensagem, e pode tentar de novo" | provado |
| CA-11 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-11: quando \"eu\" %s, o rodapé mostra \"Conta\" com \"Sair\", sem data" | provado |
| CA-12 | visual | localhost: /tarefas › botão com o nome no rodapé da barra (no celular, na gaveta), nos temas claro e escuro | conferir |

- Testes antigos: nos e2e só mudou o preparo (import do `test` de `conta.js` e o `storageState` no contexto sem JavaScript); em `estrutura.test.ts` só entrou um bloco novo.
- CA-5: cada domínio é provado na carga inicial (escritas, pela regra do `fetch`); no navegador o 401 só foi exercido pelo "Sair", porque os dados ainda não exigem sessão (specs 04 e 05).
- CA-9: a volta pelo cache do navegador (bfcache) só foi provada em componente.
- CA-10: se a pessoa fechar o menu durante o envio e ele falhar, a mensagem só aparece ao reabrir o menu.
- Os testes não foram rodados de novo nesta revisão.

Veredito: APROVADO
