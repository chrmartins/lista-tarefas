# Evidências

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-1: lista os projetos por ordem de criação com as contagens de cada um, sem misturá-los" | provado |
| CA-1 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-1: com a mesma data de criação, desempata pelo id" | provado |
| CA-2 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-2: cria o projeto com o nome aparado, 3 raias e quadro A fazer, Fazendo, Feito" | provado |
| CA-3 | unitário | packages/contracts/src/kanban.test.ts › "CA-3: nome de 1 a 50 caracteres, aparado; recusa vazio, só espaços, 51, NUL e não texto" | provado |
| CA-3 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-3: nome vazio, só espaços, com 51 caracteres ou NUL é recusado ao criar e ao renomear, sem mudar o banco" | provado |
| CA-4 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-4: nome repetido (outra caixa, espaços nas pontas) é 409 ao criar e ao renomear, sem mudar nada" | provado |
| CA-4 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-4: renomear o projeto para o próprio nome com outra caixa é permitido" | provado |
| CA-4 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-4: % e _ no nome não casam com outro nome por curinga" | provado |
| CA-4 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-4: dois POSTs simultâneos do mesmo nome criam um só projeto" | provado |
| CA-5 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-5: renomear devolve o KanbanProject com o nome aparado e a lista mostra o nome novo" | provado |
| CA-6 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-6: excluir apaga projeto, raias e cartões e deixa o outro projeto intacto" | provado |
| CA-7 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-7: id inexistente ou já excluído dá 404 ao ler, renomear, excluir e criar raia" | provado |
| CA-7 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-7: id que não é inteiro positivo dá 400" | provado |
| CA-8 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-8: o quadro traz só as raias e os cartões do projeto" | provado |
| CA-8 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-8: a raia criada entra no fim do projeto e o limite de 10 conta por projeto" | provado |
| CA-9 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-9: mover cartão para raia de outro projeto dá 400 e o cartão não sai do lugar" | provado |
| CA-9 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-9: apagar raia com moveCardsTo de outro projeto dá 400 e nada muda" | provado |
| CA-10 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-10: aplicar a migração board_project transforma o quadro em "Meu quadro" sem perder raias e cartões e o migrate diff é vazio" | provado |
| CA-11 | integração | apps/api/test/projetos.e2e-spec.ts › "CA-11: sem projetos a lista vem vazia e continua vazia depois de consultada" | provado |

Notas:
- CA-11 prova algo: se a listagem criasse "Meu quadro" sozinha (como `GET /kanban`), a lista e o `board.count()` deixariam de ser vazios. Não vi falhar executando, só conferi pela leitura do código.
- CA-7 prova algo: sem `parseId` o id `abc` não daria 400, e sem a checagem de existência e de `MAX_DATABASE_ID` o id inexistente ou 99999999999999999999 viraria erro 500 do banco, não o 404 com texto exato. Conferido pela leitura, não executado sem a mudança.
- Spec sem tela: nada a conferir visualmente. A migração no banco de desenvolvimento é passo manual do desenvolvedor (`prisma migrate deploy`), não feito pelos testes.

Veredito: APROVADO
