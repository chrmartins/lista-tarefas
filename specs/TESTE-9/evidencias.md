# Evidências — TESTE-9

Rodada de revisão: 2 (ajuste pós-entrega: lixeira na linha)

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/todos.e2e-spec.ts › "CA-1: DELETE remove só a tarefa pedida, responde 204 sem corpo e não reaproveita o id" | provado |
| CA-2 | integração | apps/api/test/todos.e2e-spec.ts › "CA-2: DELETE com id inválido responde 400 e nada some" | provado |
| CA-3 | integração | apps/api/test/todos.e2e-spec.ts › "CA-3: DELETE de id inexistente, acima de 2147483647 ou já excluído responde 404 e nada some" | provado |
| CA-3 | unitário | apps/api/src/todos/todos.service.spec.ts › "CA-3: remove recusa id inválido com 400 e id inexistente ou grande demais com 404, sem apagar nada" | provado |
| CA-4 | integração | apps/api/test/banco-indisponivel.e2e-spec.ts › "CA-4: DELETE com o banco fora responde 503 e id inválido continua 400" | provado |
| CA-5 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-5: com o painel aberto, a lixeira abre uma só confirmação, no rodapé no lugar de Editar, com foco em Cancelar sem DELETE; Cancelar e Esc a fecham e devolvem o foco à lixeira" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "com Detalhes aberto, clica na lixeira: a confirmação aparece no rodapé do painel" | provado |
| CA-6 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-6: confirmar envia um DELETE, a tarefa some da lista, da faixa e das atrasadas, o painel fecha, o foco vai a "Nova tarefa" e aparece o aviso" | provado |
| CA-6 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "confirma: a tarefa some e o aviso aparece" | provado |
| CA-7 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-7: com o DELETE em andamento, confirmar, concluir e a importância ficam desabilitados e só um DELETE é enviado" | provado |
| CA-8 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-8: rede, 500 e 4xx mantêm a tarefa e mostram o alerta com nova tentativa; 404 remove como sucesso" | provado |
| CA-9 | componente | apps/web/src/features/todos/todos-cache.test.tsx › "CA-9: GET do dia em voo + exclusão não ressuscita a tarefa quando o GET atrasado resolve" | provado |
| CA-9 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-9: excluída a tarefa, ela some da Semana e do Mês em cache sem GET extra" | provado |
| CA-10 | visual | localhost: Dia › lixeira ao lado de Detalhes, com o painel fechado e aberto, e a confirmação "Excluir esta tarefa?" | conferir |
| CA-11 | componente | apps/web/src/features/todos/detalhes-leitura.test.tsx › "CA-11: a lixeira da linha abre a confirmação abaixo da linha com foco em Cancelar; Cancelar e Esc devolvem o foco; confirmar exclui" | provado |
| CA-11 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "exclui pela lixeira da linha" | provado |

Notas:
- Os 4 avisos de lint `no-base-to-string` estão em `agenda-criacao.test.tsx` e `agenda-semana.test.tsx`, arquivos que a entrega não tocou (ausentes do `git status`), e já constam como dívida do TESTE-5 em `aprendizados.md`.
- CA-9 "some das atrasadas" é provado pelo CA-6 (Velha some de "Atrasada desde"); o teste de CA-9 em `detalhes-leitura.test.tsx` cobre Semana e Mês sem GET extra.
- O passo "recarrega e a tarefa continua excluída" da jornada reforça a persistência (CA-1 ponta a ponta).
- A jornada existente se chama "CA-1: ..." (nome preexistente); os passos novos são os que provam CA-5 e CA-6.
- Expectativa preexistente alterada só em `acessibilidade.spec.ts` › "CA-12: opera formulário, filtros e conclusão por teclado no tema escuro": ganhou a parada de Tab da lixeira (controle novo na linha), registrada em Decisões tomadas sem consulta; o resto ficou igual.
- Rodada 2 conferida pela própria sessão que fez o ajuste (não por um revisor independente). Verificação: lint, tipos, `pnpm test` (web 147, api 69, contracts 44), `pnpm test:acceptance` (api 69, e2e 9) e a jornada com `--repeat-each=2`, com `WEB_PORT=3100 API_PORT=3101`.

Veredito: APROVADO
