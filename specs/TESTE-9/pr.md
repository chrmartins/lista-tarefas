## Commit

```
feat(todos): permite excluir uma tarefa (TESTE-9)

- API: DELETE /api/todos/:id responde 204 sem corpo; id inválido 400,
  inexistente ou já excluído 404, banco fora do ar 503
- Web: lixeira nas ações da linha (Dia), com confirmação
  inline "Excluir esta tarefa?" e foco em Cancelar; a tarefa some da lista,
  da faixa de dias, da Semana, do Mês e das atrasadas, sem GET extra
- Um GET do dia em voo não ressuscita a tarefa excluída; 404 conta como sucesso
- DESIGN.md: regra do botão Excluir; jornada de agenda estendida
- Specs e evidências em specs/TESTE-9/

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## PR

Poder excluir uma tarefa (TESTE-9)

Card: TESTE-9. Base: `dcedd56`.

### O que muda

- **API:** `DELETE /api/todos/:id` (controller e `TodosService.remove`). Responde 204 sem corpo. Id inválido dá 400 (mesma mensagem do PATCH); id inexistente, acima de 2147483647 ou já excluído dá 404 `Tarefa não encontrada`; banco fora do ar dá 503. Sem mudança de schema nem de contrato.
- **Confirmação:** "Excluir esta tarefa?" (`alertdialog`, foco em Cancelar, Esc fecha), uma por tarefa: com o painel aberto, no rodapé dele, no lugar de Editar; fechado, abaixo da linha. Ao confirmar, o painel fecha, o foco vai a "Nova tarefa" e aparece o aviso "Tarefa excluída.". O painel não tem botão Excluir próprio.
- **Cache do web:** `removeTodo` no `useTodos` faz o DELETE com trava por id. A tarefa sai do dia, da faixa, da Semana, do Mês e das atrasadas, sem GET extra. Um registro `deleted` na sessão impede que um GET em voo a faça reaparecer.
- **Erros:** rede, 5xx e 4xx mantêm a tarefa e mostram o alerta dentro da confirmação, que pode ser reenviada. 404 remove a tarefa como sucesso (já foi excluída em outra aba).
- **Linha da tarefa (Dia):** lixeira ao lado do ícone de Detalhes, sempre à vista e discreta; abre a mesma confirmação logo abaixo da linha.
- **Linha e faixa:** no Dia, Detalhes, lixeira e importância ficam sempre à vista (a Semana mantém o hover); na faixa de dias, a contagem de tarefas fica à direita do número do dia.
- **DESIGN.md:** regras do Excluir (só a lixeira da linha, sempre com confirmação) e da linha sempre à vista.

Fora do escopo: desfazer, exclusão em lote, atalho de teclado, exclusão lógica (é definitiva, sem migração), excluir na Semana/Mês sem passar pelo Dia e animação de saída própria.

### Evidências

| Critério | Tipo | Teste |
|---|---|---|
| CA-1 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-1: DELETE remove só a tarefa pedida, responde 204 sem corpo e não reaproveita o id" |
| CA-2 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-2: DELETE com id inválido responde 400 e nada some" |
| CA-3 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-3: DELETE de id inexistente, acima de 2147483647 ou já excluído responde 404 e nada some" |
| CA-3 | unitário | `apps/api/src/todos/todos.service.spec.ts` › "CA-3: remove recusa id inválido com 400 e id inexistente ou grande demais com 404, sem apagar nada" |
| CA-4 | integração | `apps/api/test/banco-indisponivel.e2e-spec.ts` › "CA-4: DELETE com o banco fora responde 503 e id inválido continua 400" |
| CA-5 | componente | `apps/web/src/features/todos/detalhes-leitura.test.tsx` › "CA-5: com o painel aberto, a lixeira abre uma só confirmação, no rodapé no lugar de Editar, com foco em Cancelar sem DELETE; Cancelar e Esc a fecham e devolvem o foco à lixeira" |
| CA-5 | e2e | `apps/e2e/tests/jornada-agenda.spec.ts` › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "com Detalhes aberto, clica na lixeira: a confirmação aparece no rodapé do painel" |
| CA-6 | componente | `apps/web/src/features/todos/detalhes-leitura.test.tsx` › "CA-6: confirmar envia um DELETE, a tarefa some da lista, da faixa e das atrasadas, o painel fecha, o foco vai a "Nova tarefa" e aparece o aviso" |
| CA-6 | e2e | `apps/e2e/tests/jornada-agenda.spec.ts` › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "confirma: a tarefa some e o aviso aparece" |
| CA-7 | componente | `apps/web/src/features/todos/detalhes-leitura.test.tsx` › "CA-7: com o DELETE em andamento, confirmar, concluir e a importância ficam desabilitados e só um DELETE é enviado" |
| CA-8 | componente | `apps/web/src/features/todos/detalhes-leitura.test.tsx` › "CA-8: rede, 500 e 4xx mantêm a tarefa e mostram o alerta com nova tentativa; 404 remove como sucesso" |
| CA-9 | componente | `apps/web/src/features/todos/todos-cache.test.tsx` › "CA-9: GET do dia em voo + exclusão não ressuscita a tarefa quando o GET atrasado resolve" |
| CA-9 | componente | `apps/web/src/features/todos/detalhes-leitura.test.tsx` › "CA-9: excluída a tarefa, ela some da Semana e do Mês em cache sem GET extra" |
| CA-11 | componente | `apps/web/src/features/todos/detalhes-leitura.test.tsx` › "CA-11: a lixeira da linha abre a confirmação abaixo da linha com foco em Cancelar; Cancelar e Esc devolvem o foco; confirmar exclui" |
| CA-11 | e2e | `apps/e2e/tests/jornada-agenda.spec.ts` › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" › "exclui pela lixeira da linha" |

Nos testes antigos, só o mock `api()` e os imports foram estendidos, e o teste de teclado de `acessibilidade.spec.ts` ganhou a parada de Tab da lixeira (controle novo na linha).

### Visual a conferir

- **CA-10** (visual): no localhost, Dia › lixeira ao lado de Detalhes, com o painel fechado e aberto, e a confirmação "Excluir esta tarefa?". Conferir que a lixeira e o botão são discretos, sem competir com Editar, com contraste AA e coerente com o aviso "Descartar alterações?".

### Decisões

Do desenvolvedor:
- Spec aprovada com as cinco decisões sugeridas: botão nos Detalhes, confirmação inline, sem desfazer, 404 como sucesso e foco no campo "Nova tarefa".

Tomadas sem consulta:
- Botão no painel de Detalhes, não na linha, porque o DESIGN.md manda a linha limpa.
- Confirmação inline no padrão do "Descartar alterações?", não modal nem exclusão direta.
- 204 sem corpo, convenção REST; o web só precisa do id.
- Jornada estendida em `jornada-agenda.spec.ts`, sem arquivo novo.

### Dívidas

Nenhuma nova. Os 4 avisos de lint `no-base-to-string` (`agenda-criacao.test.tsx` e `agenda-semana.test.tsx`) já existiam na base e estão no `aprendizados.md` (TESTE-5); este PR não toca esses arquivos.

### Como ver funcionando

- Jornada em câmera lenta: `pnpm test:qa` (ou `SLOWMO=500 pnpm test:qa`). Inclui os passos de exclusão.
- Na tela: `pnpm dev`, abrir http://localhost:3000, Dia › clicar na lixeira ao lado de Detalhes.
- Testes: `pnpm test:acceptance` (com portas livres, `WEB_PORT=3100 API_PORT=3101`).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
