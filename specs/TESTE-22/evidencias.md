# Evidências: TESTE-22

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/limpar-concluidas.e2e-spec.ts › "CA-1: remove só as concluídas pedidas" | provado |
| CA-2 | integração | apps/api/test/limpar-concluidas.e2e-spec.ts › "CA-2: ignora o que não é da conta, não existe ou foi reaberto" | provado |
| CA-3 | integração | apps/api/test/limpar-concluidas.e2e-spec.ts › "CA-3: recusa corpo inválido" | provado |
| CA-4 | integração | apps/api/test/modo-leitura.e2e-spec.ts › "CA-4: modo leitura barra a limpeza das concluídas" | provado |
| CA-5 | componente | apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-5: sem concluídas o botão não existe" | provado |
| CA-6 | componente | apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-6: aparece só quando há concluída à vista" | provado |
| CA-7 | componente | apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-7: confirma antes de apagar e cancela sem pedido" | provado |
| CA-8 | componente | apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-8: limpa as concluídas e avisa quantas saíram" | provado |
| CA-9 | componente | apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-9: confirmar duas vezes faz um pedido só" | provado |
| CA-10 | componente | apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-10: falha ao limpar mantém as tarefas e permite tentar de novo" | provado |
| CA-11 | componente | apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-11: sem botão carregando nem com erro de carga" | provado |
| CA-12 | componente | apps/web/src/domains/todos/tests/limpar-concluidas.test.tsx › "CA-12: em leitura o botão fica desabilitado" | provado |
| CA-13 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre, valida o campo e limpa as concluídas" › "limpa as concluídas e confirma" | provado |
| CA-13 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre, valida o campo e limpa as concluídas" › "recarrega a página e só a pendente continua" | provado |
| CA-14 | visual | localhost: Dia com uma tarefa concluída (botão à direita de "Minha lista"); com conta em modo leitura (desabilitado); no toque (44 px) | conferir |

Notas:
- Li o código e os testes, sem mutação nem nova rodada da suíte (o implementador rodou tudo pela cópia). O "falhou sem a mudança" é do relato dele.
- CA-9: o teste prova o botão desabilitado com "Limpando…" e um pedido só; as travas por ref (`sendingRef`, `clearingRef`) não têm teste próprio, pois o desabilitado já impede o segundo clique.
- CA-14 e a aparência do botão (cor `--color-muted`, `not-allowed`, 44 px no toque) ninguém mediu em navegador; o desenvolvedor precisa conferir. Sem aprovação visual no card.
- Fora desta entrega: `.vscode/settings.json` (só `python.terminal.useEnvFile`) aparece não rastreado e não é da spec; sem segredo. Quem o criou decide se entra no commit.
- Cache do web: `applyDeleteMany` reaproveita `applyDelete` (todas as sessões e todos os caches de `['todos']`, incluindo a lista de atrasadas e a faixa); o CA-8 confere a faixa de dias, e a lista do período some na tela.
- Rodada 2 (ajuste do grupo 5, CA-14 visual): li o diff de `todos.css` e do `DESIGN.md`. Tokens `--color-line`, `--color-ink`, `--color-muted`, `--color-focus`, `--color-surface-hover`, `--space-3` e `--space-5` existem em `globals.css`; o CSS do botão bate com o CA-14 (texto `--color-ink`, borda `--color-line` de 1px, `column-gap` de `--space-5`, 44 px em `pointer: coarse`, desabilitado em `--color-muted` com `not-allowed` e sem `opacity`). A regra do `DESIGN.md` traz o motivo; a ordem de CSS e imports não mudou (só bloco novo em `todos.css`).
- Rodada 2: `limpar-concluidas.tsx` e o teste são arquivos novos (sem diff contra a base), então não dá para provar por git que não mudaram no ajuste; a tabela acima segue apontando para testes que existem com os mesmos nomes. Nenhum critério perdeu prova.
- Rodada 2: contraste conferido só pelos valores dos tokens, nenhuma ferramenta o mediu e ninguém viu o botão num navegador. No tema claro `--color-muted` (#292531) é quase igual a `--color-ink` (#17151c): o desabilitado ali quase não se distingue do ativo pela cor (só `not-allowed`); o dono deve olhar esse estado nos dois temas.
- Rodada 2: `.list-heading` agora quebra linha e tem `column-gap`; ele também é usado em `busca/search-results.tsx`, então vale olhar a busca.

Veredito: APROVADO
