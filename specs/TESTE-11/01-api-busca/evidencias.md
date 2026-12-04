# Evidências: API e contrato da busca (TESTE-11 / 01)

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/todos.e2e-spec.ts › "CA-1: acha por título ou descrição sem diferenciar caixa nem acentos, sem excluídas, e o resto da API segue igual" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: %, _ e \\ valem como texto literal e o texto é aparado" | provado |
| CA-3 | integração | apps/api/test/todos.e2e-spec.ts › "CA-3: status e priority filtram no servidor, juntos em E, e o total conta só as filtradas" | provado |
| CA-4 | integração | apps/api/test/todos.e2e-spec.ts › "CA-4: 50 itens por data e id decrescentes, total pós-filtro, poucos e nenhum" | provado |
| CA-5 | integração | apps/api/test/todos.e2e-spec.ts › "CA-5: valida q, status e priority (400), aceita 200 caracteres e ignora o que não conhece" | provado |
| CA-5 | integração | apps/api/test/banco-indisponivel.e2e-spec.ts › "CA-5: a busca com q válido dá 503 e com q inválido continua 400" | provado |
| CA-6 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-6: aplicar a migração da extensão unaccent mantém as linhas, cria a extensão e o migrate diff é vazio" | provado |
| CA-7 | unitário | packages/contracts/src/todo.test.ts › "CA-7: todoSearchQuerySchema apara q, recusa inválidos e ignora chaves desconhecidas" | provado |
| CA-7 | unitário | packages/contracts/src/todo.test.ts › "CA-7: todoSearchResponseSchema aceita { items, total } válido e recusa total ruim e item inválido" | provado |
| CA-8 | unitário | apps/api/src/todos/todos.service.spec.ts › "CA-8: a busca roda contagem e página numa única $transaction RepeatableRead, sem consulta fora dela" | provado |

Notas:
- Só o Prisma é simulado no CA-8 (dependência externa); o teste falha se a busca sair da transação ou perder o isolamento.
- Observação menor, sem reprovar: a ordem de data/id é provada só sem filtro (CA-4), e a precedência `q` sobre `status` na mensagem de 400 não tem asserção própria; o CA-5 cobre `status` sobre `priority`.
- Spec sem tela: sem jornada e2e nem telas.

Veredito: APROVADO
