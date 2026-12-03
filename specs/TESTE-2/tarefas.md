# Tarefas: TESTE-2

## 1. Fundamentos e tela

- [x] 1.1 Consultar as orientações web-next/testes e documentação Next instalada, escolher direção visual e tokens; a orientação de `frontend-design` foi informada pelo orquestrador (registrado na proposta).
- [x] 1.2 Redesenhar página, indicador da API, formulário, filtros e lista com layout responsivo, títulos longos e estados acessíveis, preservando contratos e comportamento.
- [x] 1.3 Criar skeleton e ilustrações decorativas para os estados vazios, preservando carregamento, erro e conteúdo simultâneo; implementar transições de tema, entrada apenas após criação, check e risco após confirmação, saída/reordenação/filtros e feedback de ponteiro, sem alterar semântica ou ordem.
- [x] 1.5 Aplicar preferência de movimento reduzido e foco visível; verificar contraste e navegação por testes automatizados.

## 2. Testes Playwright dos critérios

Em `apps/e2e/tests/`, nomear cada teste começando por `CA-N:`. Usar seletores
acessíveis, dados próprios ou respostas interceptadas e sincronização por
eventos/respostas, sem sleeps. Para animações, observar duração e execução no
navegador e o estado final; cobrir início, mudança e ausência sob redução.

- [x] 2.1 Teste e2e do CA-1: verificar tokens computados e sua aplicação consistente aos elementos representativos da identidade visual.
- [x] 2.2 Teste e2e do CA-2: emular ambos os esquemas e mudança durante a página aberta; verificar cores, transição e preservação do conteúdo e estado.
- [x] 2.3 Teste e2e do CA-3: verificar 320, 768 e 1440 pixels e reflow equivalente a zoom, incluindo título de 200 caracteres, ausência de overflow horizontal e controles utilizáveis.
- [x] 2.4 Teste e2e do CA-4: segurar o GET com `page.route()`, verificar skeleton, texto acessível e formulário operável; liberar para sucesso e erro e verificar substituição.
- [x] 2.5 Teste e2e do CA-5: isolar lista vazia, filtro sem resultado e falha de carga; verificar mensagens distintas e ilustrações decorativas apenas nos vazios.
- [x] 2.6 Teste e2e do CA-6: observar execução e término da entrada e unicidade; verificar que itens do GET inicial não animam como recém-criados.
- [x] 2.7 Teste e2e do CA-7: segurar e liberar PATCH, observar check e risco animados após sucesso e verificar reabertura; usar `click()` no checkbox controlado.
- [x] 2.8 Teste e2e do CA-8: observar transições de saída, reposicionamento e filtro, inclusive mudanças rápidas e conclusão no filtro, e conferir seleção, ordem e resultado final.
- [x] 2.9 Teste e2e do CA-9: verificar estados visuais de hover e pressionado em controles habilitados, ausência de feedback de interação nos desabilitados e uma única ação.
- [x] 2.10 Teste e2e do CA-10: emular movimento reduzido e verificar ausência de movimento em tema, skeleton, criação, conclusão, filtros e interação, além dos estados finais.
- [x] 2.11 Teste e2e do CA-11: medir contraste efetivo dos textos e componentes relevantes em ambos os temas e estados, inclusive alertas, seleção e foco, contra os fundos adjacentes.
- [x] 2.12 Teste e2e do CA-12: percorrer e operar formulário, filtros e checkbox por teclado em ambos os temas, verificando foco visível, nomes e estados acessíveis.
- [x] 2.13 Teste e2e do CA-13: enviar entradas inválidas e simular erro HTTP e de rede no POST; verificar alerta, texto preservado e ausência de criação.
- [x] 2.14 Teste e2e do CA-14: segurar POST e PATCH, tentar repetição e contar requisições; simular falha do PATCH e verificar estado anterior e alerta.
- [x] 2.15 Teste e2e do CA-15: controlar GET, POST e PATCH para respostas antigas e falha tardia; verificar reconciliação, unicidade, estado confirmado e ausência de erro indevido.
- [x] 2.16 Teste e2e do CA-16: com API real, criar, concluir, reabrir e filtrar tarefas, verificando confirmação, ordem e preservação das demais.

## 3. Regressão e verificação

- [x] 3.1 Preservar e executar os testes de componente existentes (incluindo corridas GET/POST/PATCH, falhas, validação e bloqueio síncrono), lint, typecheck e suítes completas web/API/Playwright via Turbo; para aceite e2e, compilar pelo Turbo e usar portas alternativas livres.
- [x] 3.3 Revisar manualmente no navegador foco, ordem de navegação, reflow, significado não dependente de cor e movimento reduzido; registrar o escopo e limites da auditoria, sem alegar aprovação estética.

## 4. Revisão 1

- [x] 4.1 Testes dos CA-1, CA-3, CA-4, CA-8 e CA-9: comparar tokens em todas as áreas, validar zoom/reflow e controles, anúncio acessível e substituição do skeleton, transições e resultados finais do filtro, e feedback hover/press sem ações duplicadas ou feedback enganoso.
- [x] 4.2 Testes dos CA-10, CA-11 e CA-12: provar remoção imediata sob movimento reduzido, medir contraste efetivo de textos/controles/foco contra fundos adjacentes e verificar foco visível durante navegação por teclado em campo, botão, filtro e checkbox; corrigir qualquer razão abaixo de WCAG AA. O placeholder claro `--color-faint: #718078` sobre superfície quase branca requer verificação.
- [x] 4.3 Testes dos CA-13 e CA-14: verificar por papel `alert` e associação acessível ao campo os erros de validação, POST e PATCH, preservando asserções de texto/estado e bloqueio de repetição.
- [x] 4.4 Teste do CA-15: segurar GET antigo, confirmar PATCH e liberar a resposta antiga; provar que a reconciliação por ID não duplica nem reverte a tarefa.
- [x] 4.5 Registrar inspeção visual parcial e seus limites na proposta; a aprovação estética do desenvolvedor não é substituível por capturas.

## 5. Revisão 2

- [x] 5.1 Teste do CA-10: sob movimento reduzido, verificar que tema, criação, conclusão, filtro, hover e press não animam nem transitam nos controles afetados, além de conferir o estado final.
- [x] 5.2 Teste do CA-11: medir contraste AA do checkbox marcado e desmarcado, dos estados aplicáveis dos controles e do foco contra as cores realmente adjacentes em ambos os temas.
- [x] 5.3 Auditoria manual WCAG focada: revisar foco, ordem de navegação, reflow, significado não dependente de cor e movimento reduzido; registrar evidências e limites sem alegar auditoria integral.

## 6. Revisão 3

- [x] 6.1 Corrigir CA-6: não animar como nova uma tarefa já exibida pelo GET quando a resposta do POST trouxer o mesmo ID.
- [x] 6.2 Teste e2e do CA-6: conferir ordem, unicidade e animação após POST e cobrir GET com o mesmo ID antes da resposta do POST, sem animação indevida no item já apresentado.
- [x] 6.3 Corrigir CA-8: usar o filtro ativo na confirmação do PATCH para preparar a saída animada mesmo quando o filtro muda durante a requisição.
- [x] 6.4 Teste e2e do CA-8: segurar PATCH iniciado em Todas, mudar para Pendentes, confirmar e verificar saída animada e ordem final dos itens restantes.
- [x] 6.5 Corrigir CA-10: cancelar imediatamente animações Web Animations de reposicionamento em andamento ao ativar movimento reduzido.
- [x] 6.6 Teste e2e do CA-10: ativar redução durante o reposicionamento e comprovar cancelamento imediato e estado final correto.
- [x] 6.7 Teste e2e do CA-11: medir contraste nos dois temas para os textos e estados ainda não cobertos, incluindo API verificando/ok, carregamento, vazios e tarefa concluída, contra seus fundos efetivos; corrigir eventuais falhas.
- [ ] 6.8 Solicitar e registrar a aprovação estética do desenvolvedor, sem confundi-la com a auditoria manual focada.
