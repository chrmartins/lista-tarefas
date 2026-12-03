# Evidências: TESTE-2

Rodada de revisão: 4

Revisão independente dos testes e da implementação desde a base da spec.
CA-6, CA-8, CA-10 e CA-11 foram conferidos diretamente no código dos testes;
os cenários adicionados para as lacunas da revisão anterior comprovam os
resultados observáveis e não usam sleeps. A verificação automatizada completa
já havia sido executada pelo fluxo; esta revisão não repetiu as suítes.

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-1: aplica tokens consistentes à identidade visual da página" | provado |
| CA-2 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-2: acompanha tema do sistema com transição e preserva conteúdo" | provado |
| CA-3 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-3: mantém título longo e controles utilizáveis sem overflow em larguras estreitas" | provado |
| CA-4 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-4: mostra skeleton acessível enquanto GET aguarda e troca por sucesso ou erro" | provado |
| CA-5 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-5: distingue lista vazia, filtro sem resultado e falha de carga com ilustrações" | provado |
| CA-6 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-6: anima somente tarefas criadas após POST e mantém cada ID único" | provado |
| CA-6 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-6: não anima novamente o ID exibido pelo GET antes do POST e preserva a ordem" | provado |
| CA-7 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-7: anima check e risco somente após PATCH confirmado e permite reabrir" | provado |
| CA-8 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-8: anima saída, reposicionamento e seleção do filtro até o resultado final" | provado |
| CA-8 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-8: usa o filtro atual ao confirmar PATCH iniciado em Todas" | provado |
| CA-9 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-9: oferece hover e pressão apenas como feedback e não duplica ações" | provado |
| CA-10 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-10: elimina movimento sob preferência reduzida e mantém as ações disponíveis" | provado |
| CA-10 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-10: remove saída em andamento ao ativar movimento reduzido" | provado |
| CA-10 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-10: cancela reposicionamento em andamento ao ativar movimento reduzido" | provado |
| CA-11 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-11: mantém contraste AA de texto, componentes e foco nos dois temas" | provado |
| CA-11 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-11: mede checkbox marcado e desmarcado, estados dos controles e foco contra fundos adjacentes" | provado |
| CA-11 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-11: mede estados de API, carregamento, vazios e título concluído nos dois temas" | provado |
| CA-12 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-12: opera formulário, filtros e conclusão por teclado em ambos os temas" | provado |
| CA-12 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-12: distingue visualmente o filtro selecionado sem depender apenas de cor" | provado |
| CA-13 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-13: valida entradas inválidas e preserva texto em erro HTTP ou de rede" | provado |
| CA-14 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-14: bloqueia envio e PATCH repetidos e preserva estado confirmado em falha" | provado |
| CA-15 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-15: reconcilia GET antigo por ID e suprime erro tardio após POST" | provado |
| CA-15 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-15: preserva PATCH confirmado contra GET antigo com o mesmo ID" | provado |
| CA-15 | componente | apps/web/src/features/todos/todos-race.test.tsx › "critério 2: se o GET já traz a tarefa criada na sessão (mesmo id), ela aparece uma vez só" | provado |
| CA-16 | e2e | apps/e2e/tests/zz-redesign.spec.ts › "CA-16: cria, conclui, reabre e filtra pela API real sem mudar ordem ou demais tarefas" | provado |

A tabela corrige a evidência anterior de CA-16, que apontava por engano para
um teste de CA-12. Todos os 16 critérios têm evidência e2e; CA-15 também tem
uma evidência de componente. A tarefa 6.8 de aprovação estética do desenvolvedor
permanece pendente, sem alegação de aprovação. A auditoria manual descrita na
proposta é focada e não constitui certificação WCAG 2.2.

## Revisão dos testes e2e (pedido do desenvolvedor)

A suíte e2e foi enxugada para o que só o navegador prova. O `zz-redesign.spec.ts`
foi substituído por `acessibilidade.spec.ts`, que mantém os testes de CA-3, CA-10
(o primeiro), CA-11 (contraste AA de texto, componentes e foco) e CA-12 (teclado),
com os mesmos nomes. Os testes de CA-1, CA-2 e CA-4 a CA-9 (animações, tokens e
estados medidos por estilo computado) saíram por serem frágeis; CA-13 a CA-15 seguem
cobertos pelos testes de componente (`todos-race`, `todos-completion`,
`todos-ajustes`, `todos-panel`), e CA-16 pela jornada em `jornada-tarefas.spec.ts`.
O `todos.spec.ts` (do TESTE-1) saiu pelo mesmo motivo: cada cenário dele está na
jornada ou nos testes de componente. O `smoke.spec.ts` virou `pagina-inicial.spec.ts`.

### Testes leves repostos

Em `apps/web/src/features/todos/todos-estados-e-animacoes.test.tsx` (componente):

| Critério | Tipo | Teste | Situação |
|---|---|---|---|
| CA-4 | componente | "CA-4: mostra skeleton e texto acessível enquanto o GET carrega, com o formulário utilizável, e troca pelo resultado" | provado |
| CA-4 | componente | "CA-4: troca o skeleton pelo erro quando o GET falha" | provado |
| CA-5 | componente | "CA-5: mostra ilustração decorativa na lista vazia e no filtro sem resultado, e nenhuma no erro de carga" | provado |
| CA-6 | componente | "CA-6: só a tarefa criada pelo POST recebe a animação de entrada, que termina ao fim da animação" | provado |
| CA-7 | componente | "CA-7: check e risco só depois do PATCH confirmado, e voltam ao reabrir" | provado |
| CA-8 | componente | "CA-8: ao filtrar, a tarefa que sai fica animando oculta e some no fim, restando só as corretas na ordem" | provado |

Provam a lógica que dispara cada animação (as classes que o CSS anima), não a
duração ou a curva. Sem teste automático, conferidos a olho com `pnpm test:qa`:
CA-1 (tokens visuais), CA-2 (tema e transição) e CA-9 (hover e pressão), que são
só CSS.
