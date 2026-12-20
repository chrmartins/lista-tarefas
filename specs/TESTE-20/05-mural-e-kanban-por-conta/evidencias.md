# Evidências: Mural e Kanban por conta

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/mural-kanban-por-conta.e2e-spec.ts › "CA-1: cada conta lista, cria e reordena só os próprios recados, com posição e camada só dela" | provado |
| CA-2 | integração | apps/api/test/mural-kanban-por-conta.e2e-spec.ts › "CA-2: recado de outra conta, ativo ou excluído, dá 404 em editar, mover, excluir e restaurar" | provado |
| CA-3 | integração | apps/api/test/mural-kanban-por-conta.e2e-spec.ts › "CA-3: o nome do projeto é único por conta, ao criar e ao renomear, e a lista é só a própria" | provado |
| CA-4 | integração | apps/api/test/mural-kanban-por-conta.e2e-spec.ts › "CA-4: projeto de outra conta dá 404 em abrir, renomear, excluir e criar raia" | provado |
| CA-5 | integração | apps/api/test/mural-kanban-por-conta.e2e-spec.ts › "CA-5: raia e cartão de outra conta dão 404 em toda operação" | provado |
| CA-6 | integração | apps/api/test/mural-kanban-por-conta.e2e-spec.ts › "CA-6: id de raia de outra conta no corpo ou na consulta dá 404 e nada muda nas duas contas" | provado |
| CA-7 | integração | apps/api/test/mural-kanban-por-conta.e2e-spec.ts › "CA-7: a primeira conta herda recados e projetos sem dono, sem mudar o resto; a seguinte não recebe nada" | provado |
| CA-8 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-8: aplicar a migração do dono de recados e projetos com %i contas não perde nem muda linha e o migrate diff é vazio" | provado |
| CA-9 | e2e | apps/e2e/tests/jornada-conta.spec.ts › "Jornada: conta" › "CA-9: a segunda conta vê o Kanban e o Mural vazios, e o projeto alheio não existe para ela" | provado |

Notas:
- Rotas de dados conferidas na leitura (todos, notes, kanban): todas filtram pela conta da sessão; sem filtro só health, cadastro, entrar e as purgas de excluídos vencidos (decisão registrada).
- Testes antigos: só o preparo mudou (`iniciarComSessao`); o caso de `moveCardsTo` de outro projeto da mesma conta segue dando 400 no teste antigo de `projetos`.
- Suíte não rodada de novo pelo revisor; a migração não foi aplicada no banco de desenvolvimento (passo do dono: `prisma generate` e `pnpm dev`).

Veredito: APROVADO
