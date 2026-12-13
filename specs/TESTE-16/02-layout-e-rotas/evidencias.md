# Evidências: 02-layout-e-rotas

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "abre a raiz e cai em /tarefas" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "vai a /kanban pelo menu lateral e a /tarefas de volta" | provado |
| CA-3 | componente | apps/web/src/app/app-shell.test.tsx › "CA-3: mostra o título em h1 e o status da API no cabeçalho" | provado |
| CA-4 | componente | apps/web/src/app/app-shell.test.tsx › "CA-4: em %s só o link \"%s\" tem aria-current=\"page\"" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "recarrega em /kanban e mantém o endereço e o item marcado" | provado |
| CA-6 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-6: a barra lateral fica visível e não existe o botão de abrir menu" | provado |
| CA-7 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-7: a barra sai da tela, o botão abre a gaveta e o foco entra nela" | provado |
| CA-8 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-8: Esc fecha a gaveta e o foco volta ao botão" | provado |
| CA-8 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-8: um toque no fundo fecha a gaveta e o foco volta ao botão" | provado |
| CA-9 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-9: escolher \"Kanban\" na gaveta fecha e abre /kanban" | provado |
| CA-10 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-10: com a gaveta fechada, o Tab nunca para num link da barra" | provado |
| CA-11 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" | provado |
| CA-12 | visual | localhost: /tarefas e /kanban, a 1280 px e a 375 px (gaveta aberta) | aprovado |
| CA-13 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-13: em ${rota} a barra vai do fim do cabeçalho ao fim da janela, parada ao rolar, sem cantos arredondados" | provado |
| CA-14 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-14: o título \"Lista de tarefas\" e o texto dos itens da barra começam no mesmo x" | provado |
| CA-15 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-15: o botão Abrir menu é só o ícone, mede ao menos 44 x 44 e o título vem logo depois" | provado |
| CA-16 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-16: em ${rota}, ao rolar até o fim, o cabeçalho fica em y = 0 e a barra vai do fim do cabeçalho ao fim da janela" | provado |
| CA-16 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-16: rolado, um ponto sobre o cabeçalho cai no cabeçalho e não no conteúdo" | provado |
| CA-16 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-16: com a gaveta aberta e a página rolada, a gaveta e o fundo escurecido ficam acima do cabeçalho" | provado |

Notas:
- CA-16: camadas (z-index 5, 10, 20 em globals.css) provadas por `elementFromPoint` no desktop e no celular com a gaveta aberta; o "falhou sem a mudança" (z-index 15 no cabeçalho; position: static) está registrado na tarefa 7.1, não refeito por mim.
- CA-11 aponta para a jornada da agenda; a prova é a suíte antiga inteira (211 Vitest, e2e antigos) passando; `api-status.test.tsx` só perdeu o teste de `HomePage` (registrado e aprovado), `alvos-de-toque.spec.ts` só ganhou um teste. `css.test.ts` foi ampliado (inclui `components/*.css`) sem mudar expectativa antiga, mas isso não está em "Decisões tomadas sem consulta".
- CA-12 e os ajustes dos grupos 5 e 6 (barra inteira, título alinhado, ícone, cabeçalho sticky de 72 px): aprovados pelo desenvolvedor, segundo o orquestrador. Não rodei a suíte; li os testes e o diff.
- Não é refatoração: sem `## Comparação com a base` exigida.

Veredito: APROVADO
