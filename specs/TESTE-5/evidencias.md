# Evidências — TESTE-5 (rodada de revisão 1)

Aprovação visual: o desenvolvedor aprovou o visual (CA-9 a CA-11), por autorização expressa registrada em `Decisões do desenvolvedor`.

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/agenda-navegacao.test.tsx, todos-ajustes.test.tsx, todos-panel.test.tsx, todos-race.test.tsx (só preparo: `withoutWeekStrip`, expectativas intactas no `git diff`) | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passos antigos intactos; dois passos novos acrescentados) | provado |
| CA-1 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-3: mantém título longo e controles utilizáveis sem overflow em larguras estreitas"; "CA-10: elimina movimento sob preferência reduzida e mantém as ações disponíveis"; "CA-11: mantém contraste AA de texto, componentes e foco no tema escuro" (mesmos limiares e elementos; deixou de rodar no tema claro, removido) | provado |
| CA-2 | componente | apps/web/src/features/todos/agenda-faixa.test.tsx › "CA-2: mostra sete botões de segunda a domingo com dia, número e contagem, e vira o ano" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passo "vê a faixa com sete dias e o dia aberto destacado") | provado |
| CA-3 | componente | apps/web/src/features/todos/agenda-faixa.test.tsx › "CA-3: marca alta pendente, ignora concluída e atrasadas, e a contagem não muda com filtros" | provado |
| CA-4 | componente | apps/web/src/features/todos/agenda-faixa.test.tsx › "CA-4: clicar num dia abre esse dia mantendo os filtros; destaca o aberto e identifica hoje" | provado |
| CA-4 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passo "clica noutro dia da faixa e abre esse dia") | provado |
| CA-5 | componente | apps/web/src/features/todos/agenda-faixa.test.tsx › "CA-5: as setas de semana e Hoje movem 7 dias e voltam, mantendo o dia da semana" | provado |
| CA-6 | componente | apps/web/src/features/todos/agenda-faixa.test.tsx › "CA-6: sem faixa nas visões Semana e Mês" | provado |
| CA-7 | componente | apps/web/src/features/todos/agenda-faixa.test.tsx › "CA-7: com a consulta da semana %s, os dias aparecem sem contagem e a lista segue" (it.each pendente/erro) | provado |
| CA-7 | componente | apps/web/src/features/todos/agenda-faixa.test.tsx › "CA-7: criar e concluir atualizam a contagem e a marca da faixa" | provado |
| CA-8 | componente | apps/web/src/features/todos/agenda-faixa.test.tsx › "CA-8: o placeholder traz o dia da semana aberto e o nome acessível segue "Nova tarefa"" | provado |
| CA-8 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-12: opera formulário, filtros e conclusão por teclado no tema escuro" (ordem de Tab visual, autorizada) | provado |
| CA-9 | visual | telas/depois/com-tarefas-dark-desktop.png, vazia-dark-desktop.png, semana-com-tarefas-dark-desktop.png, mes-com-tarefas-dark-desktop.png (comparar com telas/antes/ e telas/comparar.html) | aprovado |
| CA-10 | visual | telas/depois/com-tarefas-dark-celular.png, semana-com-tarefas-dark-celular.png (sem overflow: acessibilidade.spec.ts › "CA-3: mantém título longo e controles utilizáveis sem overflow em larguras estreitas") | aprovado |
| CA-11 | visual | telas/depois/com-tarefas-dark-desktop.png, com-tarefas-dark-celular.png, erro-dark-celular.png (paleta escura; contraste: acessibilidade.spec.ts › "CA-11: mantém contraste AA de texto, componentes e foco no tema escuro") | aprovado |

## Observações da revisão

- CA-1: no `git diff 2780dc8` dos testes antigos só mudaram imports e `vi.stubGlobal('fetch', withoutWeekStrip(...))`. Nenhuma expectativa afrouxada. Nenhum `.skip`/`.only` novo (o `test.skip` de `telas.spec.ts` já existia e é o previsto).
- `acessibilidade.spec.ts › CA-12`: expectativas de ordem de Tab trocadas pela ordem visual (autorizado). Foco visível, Enter, Espaço e filtros mantidos. A Importância recebe `focus()` direto após a Data (já era assim na base). Ressalva leve, não reprova.
- Não rodei a suíte: confiei no resultado do implementador. Rodei só `pnpm lint` para os warnings.
- Telas em `telas/depois/` e `antes/`; comparação em `comparar.html` (visual aprovado pelo desenvolvedor).
