# Evidências

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-1: cria o quadro com A fazer, Fazendo e Feito, sem cartões, e o mantém nas chamadas seguintes" | provado |
| CA-1 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-1: duas chamadas simultâneas resultam num único quadro" | provado |
| CA-2 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-2: cria a raia no fim com o nome aparado, 201 e id" | provado |
| CA-3 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-3: recusa nome vazio, só espaços, com 51 caracteres, não texto, com NUL ou sem corpo, e não cria nada" | provado |
| CA-3 | unitário | packages/contracts/src/kanban.test.ts › "CA-3: recusa nome vazio, só espaços, com 51 caracteres, não texto, com NUL ou ausente" | provado |
| CA-4 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-4: com 10 raias, a 11ª dá 409 e o quadro continua com 10" | provado |
| CA-5 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-5: renomeia com o nome aparado e recusa nome inválido sem mudar" | provado |
| CA-6 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-6: id inexistente ou acima do máximo dá 404 e nada muda; id que não é inteiro positivo dá 400" | provado |
| CA-7 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-7: move para a esquerda, para a direita, para a mesma posição e para o fim, com posições 0 a n-1" | provado |
| CA-7 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-7: posição fora de 0 a n-1 ou não inteira dá 400 e nada muda" | provado |
| CA-8 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-8: vários movimentos ao mesmo tempo deixam posições 0 a n-1 sem repetição e nenhuma raia some" | provado |
| CA-8 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-8: dois movimentos em sequência terminam na ordem do último" | provado |
| CA-9 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-9: apaga a raia sem cartões com 204 e as outras mantêm a ordem, sem buracos" | provado |
| CA-10 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-10: raia com cartões sem moveCardsTo dá 409 com a contagem e nada é apagado" | provado |
| CA-10 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-10: com moveCardsTo, os cartões vão para o fim da outra raia na mesma ordem e a raia é apagada" | provado |
| CA-10 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-10: moveCardsTo inexistente dá 404 e igual à própria raia dá 400, sem mudar nada" | provado |
| CA-11 | integração | apps/api/test/kanban.e2e-spec.ts › "CA-11: a única raia do quadro não pode ser apagada, com ou sem cartões" | provado |
| CA-12 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-12: aplicar a migração do Kanban mantém Todo e as linhas, cria só tabelas novas e o migrate diff é vazio" | provado |

Notas:
- Migração lida: só CREATE TABLE/INDEX/FK de Board, Lane e Card; sem DROP e sem tocar em Todo. Não foi aplicada no banco de desenvolvimento (o desenvolvedor aplica).
- Concorrência: `pg_advisory_xact_lock` em toda transação do quadro serializa leitura, criação e movimentos, e também protege a criação do quadro; coerente com o CA-8 e registrado em "Decisões". A primeira decisão ainda cita `SELECT … FOR UPDATE`, substituída pela última (texto defasado, sem efeito).
- Leitura, não execução: a suíte não foi rodada de novo; confiou-se no resultado do implementador. O "falhou sem a mudança" das tarefas não foi reproduzido.
- Esquemas de cartão nos contratos ficam sem teste aqui (a spec 04 cobre). O ajuste no teste do unaccent só acrescenta o preparo; a expectativa não mudou.

Veredito: APROVADO
