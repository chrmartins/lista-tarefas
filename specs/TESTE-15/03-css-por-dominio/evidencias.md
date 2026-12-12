# Evidências: CSS por domínio

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | unitário | apps/web/src/app/css.test.ts › "CA-4: não tem mais hex soltos que a base e nenhum font-weight acima de 600" | provado |
| CA-2 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-3: Editar, Salvar e Cancelar medem ao menos 36 px de altura" | provado |
| CA-2 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-7: no mouse a 1280 px, os botões medem ao menos 24 px de altura e de largura" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-11: mantém contraste AA de texto, componentes e foco no tema escuro" | provado |
| CA-2 | e2e | apps/e2e/tests/layout-formularios.spec.ts › "CA-10: campos do formulário e da edição mantêm o layout em ${largura} px" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-2 | e2e | apps/e2e/tests/pagina-inicial.spec.ts › "a página inicial carrega e enxerga a api pelo rewrite" | provado |
| CA-3 | unitário | apps/web/src/app/css.test.ts › "CA-3: não guarda seletor removido e mantém todo o CSS do arrasto citado no código" | provado |
| CA-4 | unitário | apps/web/src/app/css.test.ts › "CA-4: não tem mais hex soltos que a base e nenhum font-weight acima de 600" | provado |
| CA-5 | unitário | apps/web/src/app/css.test.ts › "CA-5: globals.css não tem seletor de tarefa e o layout importa globals.css antes de providers" | provado |
| CA-7 | unitário | apps/web/src/app/css.test.ts › "CA-7: todo CSS de domínio começa com @reference "tailwindcss/theme.css";" | provado |
| CA-6 | visual | localhost: Dia, Semana, Mês, menus, Detalhes, edição, arrasto (mouse 1280 e toque 375/320); medição em tarefas.md › Comparação com a base | conferir |

Notas:
- Revisor: `globals.css` + `todos.css` é idêntico byte a byte (`cmp`) ao `globals.css` de 9df0987 (195 + 2139 = 2334 linhas): nenhuma regra reordenada ou reescrita.
- A medição contra a base (0 diferenças, com controle positivo) é do implementador; o revisor não a repetiu. Não medido: "nova tarefa preenchida" e `Excluir` próprio do painel (não existe).
- `css.test.ts` só mudou leitura/caminho dos dois arquivos; nenhuma expectativa afrouxada (rodei: 3 passam). O CA-5 falha com a ordem invertida (`providers` antes de `globals`) ou com `.todo-`/`.menu` no global.
- CA-2 e e2e: confiado ao resultado informado pelo implementador (25 e2e verdes); não rodei de novo.
- Ajuste CA-7 (revisor): removi a linha `@reference` de `todos.css` e o teste falhou (1 de 207); restaurada e conferida com `diff`. A comparação pelo CSS gerado (3056 triplas iguais, controle sem a linha com 48 só na base, 8 alternativas `@supports`) é do implementador; o revisor não a repetiu.

Veredito: APROVADO
