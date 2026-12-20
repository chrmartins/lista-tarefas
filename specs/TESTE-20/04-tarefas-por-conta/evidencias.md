# Evidências: API só com sessão e tarefas por conta

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/tarefas-por-conta.e2e-spec.ts › "CA-1: toda rota registrada responde 401 sem sessão válida, menos health, cadastro e entrar" | provado |
| CA-2 | integração | apps/api/test/tarefas-por-conta.e2e-spec.ts › "CA-2: cada conta lista (tudo ou por intervalo) e cria só as próprias, mesmo com o userId da outra no corpo" | provado |
| CA-3 | integração | apps/api/test/tarefas-por-conta.e2e-spec.ts › "CA-3: os itens e o total da busca contam só as tarefas da conta" | provado |
| CA-4 | integração | apps/api/test/tarefas-por-conta.e2e-spec.ts › "CA-4: editar, excluir ou restaurar a tarefa de outra conta dá o 404 de um id inexistente e não muda nada" | provado |
| CA-5 | integração | apps/api/test/tarefas-por-conta.e2e-spec.ts › "CA-5: conta nova num banco que já tem dono recebe a lista vazia" | provado |
| CA-6 | integração | apps/api/test/tarefas-por-conta.e2e-spec.ts › "CA-6: a primeira conta herda as tarefas sem dono, também as excluídas, e a seguinte não herda" | provado |
| CA-6 | integração | apps/api/test/tarefas-por-conta.e2e-spec.ts › "CA-6: cadastro que falha %s não cria a conta nem herda nada" | provado |
| CA-6 | integração | apps/api/test/tarefas-por-conta.e2e-spec.ts › "CA-6: com dois primeiros cadastros ao mesmo tempo, só a conta mais antiga herda" | provado |
| CA-7 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-7: aplicar a migração do dono das tarefas com %i contas não perde nem muda linha e o migrate diff é vazio" | provado |
| CA-8 | integração | apps/api/test/banco-indisponivel.e2e-spec.ts › "CA-8: com o banco fora, pedido com cookie dá 503 (não 401) e o cookie não é apagado" | provado |
| CA-9 | e2e | apps/e2e/tests/jornada-conta.spec.ts › "Jornada: conta" › "CA-9: sai, cria a segunda conta e, no Dia, não acha a tarefa da primeira nem pela busca" | provado |

Notas:
- Testes antigos (HTTP, service e e2e): só o preparo mudou; suíte não rodada de novo pelo revisor.
- A migração não foi aplicada no banco de desenvolvimento (passo do dono, antes de usar o código novo).
- Em produção, a primeira conta criada leva as tarefas sem dono: o dono deve se cadastrar logo após o deploy.
- Até a spec 05, qualquer conta vê o Mural e o Kanban de todos.

Veredito: APROVADO
