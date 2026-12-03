# Evidências: TESTE-3 — Query e Zustand

Rodada de revisão: 3

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/todos-cache.test.tsx › "CA-1: escrita confirmada atualiza os dois observadores do cache compartilhado" | provado |
| CA-2 | componente | apps/web/src/features/todos/todos-ajustes.test.tsx › "repete o GET após falha de %s e se recupera" | provado |
| CA-2 | componente | apps/web/src/features/todos/todos-ajustes.test.tsx › "após três falhas de %s mostra erro, com esperas de 1 s e 2 s" | provado |
| CA-2 | componente | apps/web/src/features/todos/todos-ajustes.test.tsx › "recupera na terceira tentativa depois de falhas de rede e 5xx" | provado |
| CA-2 | componente | apps/web/src/features/todos/todos-ajustes.test.tsx › "não repete GET 4xx" | provado |
| CA-2 | componente | apps/web/src/features/todos/todos-ajustes.test.tsx › "desmontar cancela as tentativas pendentes" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-ajustes.test.tsx › "descarta no GET item %s e preserva o válido" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-ajustes.test.tsx › "trata no POST item %s como falha" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-ajustes.test.tsx › "%s mostra a mensagem correta" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-panel.test.tsx › "falha de rede no POST: mostra mensagem genérica e reabilita o botão" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-race.test.tsx › "a trava é liberada quando o envio falha: dá para tentar de novo" | provado |
| CA-4 | componente | apps/web/src/features/todos/todos-race.test.tsx › "critério 1: a tarefa criada enquanto o GET carrega continua na lista depois do GET" | provado |
| CA-4 | componente | apps/web/src/features/todos/todos-race.test.tsx › "critério 2: se o GET já traz a tarefa criada na sessão (mesmo id), ela aparece uma vez só" | provado |
| CA-4 | componente | apps/web/src/features/todos/todos-race.test.tsx › "critério 2: reconcilia pelo id — repetida vem do servidor, a que o GET ainda não conhece fica" | provado |
| CA-4 | componente | apps/web/src/features/todos/todos-race.test.tsx › "CA-4: reconcilia por id quando o POST começa durante o GET e confirma depois dele" | provado |
| CA-4 | componente | apps/web/src/features/todos/todos-race.test.tsx › "com o GET pendente, uma tarefa criada fica na tela e o GET que falha 3×503 depois não mostra o erro de carga" | provado |
| CA-5 | componente | apps/web/src/features/todos/todos-completion.test.tsx › "preserva PATCH confirmado quando o GET inicial retorna uma versão antiga" | provado |
| CA-6 | componente | apps/web/src/features/todos/todos-race.test.tsx › "critério 3: Enter duplo antes da tela atualizar faz um único POST" | provado |
| CA-6 | componente | apps/web/src/features/todos/todos-race.test.tsx › "critério 3: clique duplo em "Adicionar" antes da tela atualizar faz um único POST" | provado |
| CA-6 | componente | apps/web/src/features/todos/todos-race.test.tsx › "a trava é liberada quando o envio falha: dá para tentar de novo" | provado |
| CA-7 | componente | apps/web/src/features/todos/todos-completion.test.tsx › "CA-9: recusa HTTP e falha de rede preservam estado, mostram erro e desabilitam durante cada atualização" | provado |
| CA-8 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-8 | componente | apps/web/src/features/todos/todos-completion.test.tsx › "CA-7: filtra tarefas na ordem de criação e indica o filtro selecionado de forma acessível" | provado |
| CA-9 | componente | apps/web/src/features/health/api-status.test.tsx › "mostra "verificando" enquanto a resposta não chega" | provado |
| CA-9 | componente | apps/web/src/features/health/api-status.test.tsx › "mostra "API: ok" quando /api/health responde { status: "ok" }" | provado |
| CA-9 | componente | apps/web/src/features/health/api-status.test.tsx › "mostra "API: indisponível" quando a resposta não é 2xx (rewrite sem api)" | provado |
| CA-9 | componente | apps/web/src/features/health/api-status.test.tsx › "mostra "API: indisponível" quando o fetch falha" | provado |
| CA-9 | componente | apps/web/src/features/health/api-status.test.tsx › "mostra "API: indisponível" quando o corpo não é { status: "ok" }" | provado |

`%s` é o nome parametrizado declarado no código. As linhas de cada critério provado se complementam.

## Lacunas e observações

- CA-4: o teste ampliado mantém a verificação de id coincidente e, em montagem isolada, confirma POST de id diferente com o mesmo título de item do GET, preservando ambos na ordem. Complementa os testes de POST confirmado antes do GET e de falha tardia do GET.
- As lacunas adicionais de prova já aceitas na proposta permanecem registradas, sem exigir testes fora das exceções autorizadas.
- A jornada e as 16 imagens de referência existem em `specs/TESTE-3/01-zod-formulario-api/telas/antes/`. Foram abertas `com-tarefas-dark-desktop.png` e `erro-light-celular.png`, sem problema evidente; a data de captura anterior à migração não é verificável pelas imagens. Não há critério visual nesta entrega.
- A jornada usa `tarefas.last()` sobre a lista inteira; o e2e preexistente de acessibilidade mede movimento. A dívida e a decisão de não alterar esses testes estão documentadas na spec 01.
- Segundo o verificador, build, lint, typecheck, `pnpm test` (131 passaram) e `pnpm test:acceptance` (46 passaram) passaram, alguns com cache Turbo. Não foram reexecutados nesta revisão.
