# Evidências: painel de detalhes (leitura)

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-1: Detalhes vem antes do selo e o sufixo só aparece com descrição, no Dia e na Semana" | provado |
| CA-2 | visual | specs/TESTE-7/telas/02-painel-detalhes/detalhes-fechado-dark-desktop.png (e `-celular.png`) | aprovado |
| CA-3 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-3: botão e título abrem e fecham; checkbox, selo e botão de outro não contam como título" | provado |
| CA-3 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passos "abre pelo título e fecha de novo", "fecha com Espaço…") | provado |
| CA-4 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-4: abrir o painel de outra tarefa fecha o primeiro" | provado |
| CA-5 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-5: foco no painel ao abrir e no botão ao fechar; o botão é nativo (Enter e Espaço o acionam)" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passos de Enter e Espaço reais, foco no painel e de volta ao botão) | provado |
| CA-6 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-6: preserva quebras de linha, mostra \"Sem descrição.\" e não interpreta HTML" | provado |
| CA-7 | unitário | apps/web/src/features/todos/linkify.test.ts › "CA-7: só http e https viram link e a pontuação final fica fora" | provado |
| CA-7 | unitário | apps/web/src/features/todos/linkify.test.ts › "CA-7: outros esquemas e endereços sem esquema ficam como texto" | provado |
| CA-7 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-7: só http e https viram link seguro; o resto fica como texto" | provado |
| CA-8 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-8: o rodapé mostra a data original e acompanha a importância e a conclusão com o painel aberto" | provado |
| CA-8 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-8: concluir a tarefa com o painel aberto não o fecha" | provado |
| CA-9 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-9: na Semana, Detalhes abre o Dia da tarefa com o painel aberto e em foco" | provado |
| CA-9 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passo "na Semana, Detalhes volta ao Dia com o painel aberto") | provado |
| CA-10 | visual | specs/TESTE-7/telas/02-painel-detalhes/detalhes-leitura-dark-desktop.png (e `-celular.png`) | aprovado |
| CA-11 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-11: o ícone Detalhes e o texto do painel passam AA e o foco do botão é visível" | provado |

## Observações

- Telas abertas: leitura no desktop e no celular. Painel com descrição longa rola por dentro, rodapé fixo visível, sem estouro em 375 px; ícones com contorno e seta. Nada errado a apontar.
- Segurança dos links: `linkify` só casa `https?://`, o React renderiza texto (sem `dangerouslySetInnerHTML`), links com `target="_blank"` e `rel="noopener noreferrer"`.
- Acessibilidade: botão nativo com `aria-expanded`/`aria-controls`, região nomeada com `tabindex=-1`, foco gerenciado.
- Ressalva não bloqueante: o item "O que muda" sobre `isTodo` rejeitar `description` que não seja texto não tem teste específico (não é critério CA); a mudança em `use-todos.ts` é uma linha simples.
