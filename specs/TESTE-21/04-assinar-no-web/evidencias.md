# Evidências: assinar no web

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-1: situação %s (assinaturaAte %s) mostra "%s"" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-assinatura.spec.ts › "Jornada: assinatura" › "CA-1: a conta nova vê o prazo grátis e o botão de assinar no menu" | provado |
| CA-2 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-2: conta isenta não vê texto de cobrança nem botões de assinatura" | provado |
| CA-3 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-3: em %s o botão "Assinar por R$ 9,90/mês" aparece: %s" | provado |
| CA-3 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-3: "Assinar" pede o checkout e leva a página à URL recebida" | provado |
| CA-4 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-4: em %s "Gerenciar assinatura" pede o portal e leva a página à URL recebida" | provado |
| CA-5 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-5: com o pedido em andamento, o segundo clique não envia outro e o botão fica desabilitado" | provado |
| CA-5 | componente | apps/web/src/app/app-shell.test.tsx › "CA-5: clicar em "Gerenciar assinatura" em %s desabilita o outro e sai um pedido só" | provado |
| CA-5 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-5: na falha de %s a mensagem aparece junto do botão, que volta a funcionar" | provado |
| CA-5 | componente | apps/web/src/domains/conta/menu-da-conta.test.tsx › "CA-5: no 409 a situação é lida de novo e o menu passa a mostrar "Assinatura ativa"" | provado |
| CA-6 | componente | apps/web/src/app/app-shell.test.tsx › "CA-6: em `pendente` o topo do conteúdo avisa e oferece "Gerenciar assinatura", antes do conteúdo" | provado |
| CA-6 | componente | apps/web/src/app/app-shell.test.tsx › "CA-6: em `%s` não há aviso" | provado |
| CA-7 | componente | apps/web/src/domains/conta/volta-da-assinatura.test.tsx › "CA-7: sem a situação mudar, mostra "Confirmando pagamento…" e consulta "eu" a cada 2 s" | provado |
| CA-7 | componente | apps/web/src/domains/conta/volta-da-assinatura.test.tsx › "CA-7: quando vira %s, mostra "Assinatura confirmada." com "Voltar ao app" e para de consultar" | provado |
| CA-7 | e2e | apps/e2e/tests/jornada-assinatura.spec.ts › "Jornada: assinatura" › "CA-7: de volta, a página confirma quando o evento assinado da Stripe chega pelo web" | provado |
| CA-8 | componente | apps/web/src/domains/conta/volta-da-assinatura.test.tsx › "CA-8: sem confirmação em 30 s mostra o aviso com "Voltar ao app" e para de consultar" | provado |
| CA-8 | componente | apps/web/src/domains/conta/volta-da-assinatura.test.tsx › "CA-8: com "eu" falhando o tempo todo o prazo vence do mesmo jeito, e uma falha no meio não derruba a espera" | provado |
| CA-9 | componente | apps/web/src/domains/conta/volta-da-assinatura.test.tsx › "CA-9: no cancelamento mostra a mensagem e "Voltar ao app", sem erro e sem consultar" | provado |
| CA-10 | visual | localhost: /tarefas com conta pendente (menu e aviso), /assinatura?retorno=ok e ?retorno=cancelado, nos dois temas, 375 e 1280 | conferir |

Notas:
- A trava `if (pedindo) return` isolada não é provável em jsdom (decisão registrada); o compartilhamento entre menu e aviso agora é provado nos dois sentidos.
- Teste antigo: só mudou o caso "depois do vencimento" e o preparo do `eu`, como listado no tarefas.md.
- A jornada e2e não foi vista falhar sem a mudança (limite do implementador).

Veredito: APROVADO
