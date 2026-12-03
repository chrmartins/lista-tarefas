# Evidências: edição no painel de detalhes

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-1: Editar mostra os campos preenchidos, Salvar e Cancelar, com o foco no título" | provado |
| CA-2 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-2: Salvar envia só os campos alterados e a linha, o nome acessível e o painel mostram o novo valor; descrição vazia remove o sufixo" | provado |
| CA-3 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-3: Cancelar e Esc (também na área de texto) voltam à leitura sem PATCH, com o foco no painel" | provado |
| CA-4 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-4: o contador surge a partir de 49.000, mostra o limite em 50.000 e o colado maior é truncado" | provado |
| CA-5 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-5: título vazio ou só espaços e data apagada mostram a mensagem, sem PATCH e sem perder o texto" | provado |
| CA-6 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-6: falha de rede, 400 com mensagem e 500 mantêm a edição e o texto; Salvar tenta de novo" | provado |
| CA-7 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-7: com o PATCH em andamento, cliques repetidos enviam um só e Salvar e Cancelar ficam desabilitados" | provado |
| CA-8 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-8: fechar ou abrir outra tarefa com edição suja pergunta antes; sem alteração, não pergunta" | provado |
| CA-8 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passo "edita e tenta fechar: o aviso de descartar aparece e Continuar editando mantém o texto") | provado |
| CA-9 | componente | apps/web/src/features/todos/detalhes-edicao.test.tsx › "CA-9: salvar com data nova abre o Dia novo com o painel em leitura; o dia antigo perde a tarefa e a faixa atualiza" | provado |
| CA-9 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passo "muda a data ao salvar e o painel segue a tarefa no novo dia") | provado |
| CA-10 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" (passos "edita a descrição com link e quebra de linha, salva e vê o link clicável" e "recarrega a página e a descrição persiste") | provado |
| CA-11 | visual | telas/03-edicao-detalhes/edicao-campos-dark-desktop.png, edicao-campos-dark-celular.png (também edicao-contador, edicao-descartar, edicao-erro, desktop e celular) | aprovado |

## Observações da revisão

- Aprovação visual: informada pelo orquestrador (o desenvolvedor aprovou as telas da 03 após os ajustes). Abri `edicao-campos-dark-desktop.png` e `edicao-erro-dark-celular.png`: layout coerente, Salvar caramelo e Cancelar visíveis, sem estouro em 375 px. Na tela do erro no celular a mensagem de erro não aparece no quadro (a área de descrição longa ocupa o corpo rolável), então a foto não mostra o alerta; é só um ponto de atenção, já aprovado.
- Decisões registradas: (a) faixa rolável (teste "faixa rolável: …" em agenda-faixa.test.tsx e e2e "faixa de dias no celular: …" em acessibilidade.spec.ts) está em "Decisões do desenvolvedor"; (b) o 4xx com `message` indo também ao alerta global dos PATCHs de conclusão e selo está em "Decisões tomadas sem consulta". Nenhuma expectativa de teste existente foi mudada nos testes web (diff sem linhas removidas em `*.test.tsx`).
- Em `acessibilidade.spec.ts` foi removida uma asserção que media estilo computado (`.todos-card` com `background-color rgb(33, 36, 51)`), por causa da mudança manual do fundo para `#161616` feita pelo desenvolvedor; é coerente com a skill sdd-e2e (cor exata não se mede em e2e), mas a remoção não estava listada nas decisões; não reprova.
- Acessibilidade conferida no código e nos testes: `role="alertdialog"` com `aria-labelledby`, foco inicial em Continuar editando, Esc com o aviso equivale a Continuar editando, Esc fora do envio volta à leitura, contador com `aria-live="polite"` via `aria-describedby`, erros com `role="alert"`.
- Nome do teste de jornada ("CA-1: navega no Dia…") vem da spec 02 e não cita CA-8/9/10; só os passos citam o assunto. Não é tarefa.
