# Evidências

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-1: cria no fim da raia com título aparado, descrição aparada e 201; descrição vazia some" | provado |
| CA-2 | unitário | packages/contracts/src/kanban.test.ts › "CA-2: título de 1 a 200 caracteres, aparado; recusa vazio, só espaços, 201, NUL e não texto" | provado |
| CA-2 | unitário | packages/contracts/src/kanban.test.ts › "CA-2: descrição opcional, aparada, até 50.000; vazia vira ausente; recusa 50.001, NUL e não texto" | provado |
| CA-2 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-2: título inválido dá 400 com a mensagem do título e nada é criado" | provado |
| CA-2 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-2: descrição inválida dá 400 com a mensagem da descrição e nada é criado" | provado |
| CA-2 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-2: raia inexistente dá 404 e id que não é inteiro positivo dá 400, sem criar" | provado |
| CA-3 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-3: edita só o que veio, descrição vazia remove, e o GET mostra" | provado |
| CA-3 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-3: corpo inválido, vazio ou com chave de movimento dá 400 e nada muda; cartão inexistente dá 404" | provado |
| CA-3 | unitário | packages/contracts/src/kanban.test.ts › "CA-3: edição é parcial, aceita descrição vazia e recusa corpo vazio ou com chave de movimento" | provado |
| CA-4 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-4: exclui com 204, os seguintes sobem sem buraco e a segunda exclusão dá 404" | provado |
| CA-5 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-5: reordena na mesma raia (cima, baixo, mesma, fim) com posições 0 a n-1" | provado |
| CA-6 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-6: move para outra raia no início, no meio e no fim, fechando e abrindo espaço" | provado |
| CA-7 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-7: movimento inválido dá 404 ou 400 e nada muda" | provado |
| CA-8 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-8: 30 movimentos ao mesmo tempo entre duas raias não perdem nem duplicam cartões e as posições ficam 0 a n-1" | provado |
| CA-8 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-8: dois movimentos em sequência do mesmo cartão terminam na posição do último" | provado |
| CA-9 | integração | apps/api/test/kanban-cartoes.e2e-spec.ts › "CA-9: apagar a raia com moveCardsTo leva os cartões criados pela rota ao fim do destino, na mesma ordem, contíguos" | provado |

- Mutação temporária no service (restaurado, conferido por diff): falharam o teste certo CA-1 (posição 0; descrição vazia gravada), CA-2 (sem 404 de raia grande; id 0 aceito), CA-3 (sem 404 no PATCH), CA-4 (sem renumerar; sem 404), CA-5 (sem tirar o cartão do destino), CA-6 (sem renumerar origem), CA-7 (sem limite de posição; sem 404 de cartão), CA-9 (base 0) e CA-8 sem a trava (5 de 5 execuções falharam; com a trava, 5 de 5 passaram, sem instabilidade).
- Contratos: limite 50.000, `transform` da descrição vazia e `strictObject` quebrados de propósito falham `kanban.test.ts`.
- O teste "dois movimentos em sequência" não foi mutado sozinho: é provado pelo comportamento das posições, e a mutação do CA-5 já o atinge indiretamente (não conferido). Spec 03 não regrediu: `kanban.e2e-spec.ts` 16/16 e contracts 52/52.
- `createCardSchema` sem `laneId` e descrição vazia virando ausente por `transform` estão coerentes com a proposta e cobertos acima. A frase "falhou sem a mudança" das tarefas agora tem prova por mutação para os itens que o implementador não tinha visto.

Veredito: APROVADO
