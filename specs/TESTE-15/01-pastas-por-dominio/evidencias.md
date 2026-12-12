# Evidências: pastas por domínio

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/todos/tests/todos-race.test.tsx › "critério 1: a tarefa criada enquanto o GET carrega continua na lista depois do GET" | provado |
| CA-1 | componente | apps/web/src/domains/todos/estado/filter-store.test.tsx › "CA-1: inicia no dia local e mantém o estado da visão e dos filtros" | provado |
| CA-1 | componente | apps/web/src/domains/health/api-status.test.tsx › "mostra "API: ok" quando /api/health responde { status: "ok" }" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" | provado |
| CA-2 | e2e | apps/e2e/tests/pagina-inicial.spec.ts › "a página inicial carrega e enxerga a api pelo rewrite" | provado |
| CA-2 | e2e | apps/e2e/tests/layout-formularios.spec.ts › "CA-10: campos do formulário e da edição mantêm o layout em ${largura} px" | provado |
| CA-3 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-3: o painel e os detalhes são orquestradores pequenos e os demais arquivos ficam em até 250 linhas" | provado |
| CA-4 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-4: nenhum componente ou hook importa o painel, e a ficha usa o que o hook de arrasto exporta" | provado |
| CA-5 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-5: app/ importa de domínios só pelo index.ts" | provado |
| CA-6 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-6: a checagem aponta uma violação por regra e aceita os imports permitidos" | provado |
| CA-6 | unitário | apps/web/src/domains/estrutura.test.ts › "CA-6: no código real, ninguém importa de dentro de outro domínio e components/ e lib/ não importam de domains/" | provado |

Notas:
- Refatoração conferida no diff: nos 25 testes movidos só mudaram imports (`@/test-utils`, `@/lib/dates`, `../todos-panel`, `../dados/use-todos`, `@/app/page`); os nomes de `it(`/`test(` são idênticos aos da base (173 linhas de nome antes e depois, 27 arquivos de teste). `apps/e2e` e `globals.css` sem diff. `app/css.test.ts` só trocou os caminhos de `DRAG_HOOKS`.
- `estrutura.test.ts`: limites 300/150/250 e exceções iguais; os 4 ajustes registrados não afrouxam (o regex do painel ficou mais amplo, e o `index.ts` excluído só existe por desenho). Lacuna aceita: o `index.ts` do domínio não é checado contra importar o painel de volta (a base nem tinha `index.ts`).
- CA-1 e CA-2 são suítes inteiras reaproveitadas: as 3 e 4 linhas acima são amostras; o resultado completo (web 203, e2e 25, jornadas com `--repeat-each=2`) é do implementador e não foi rodado de novo aqui.
- `git grep "features/"` fora de `specs/` está vazio e `features/` não existe. Comparação com a base medida (36 estados, 0 diferenças) em `tarefas.md`. `.vscode/` não rastreado é de 3/12, anterior à spec.

Veredito: APROVADO
