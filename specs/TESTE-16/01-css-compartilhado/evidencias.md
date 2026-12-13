# Evidências

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/todos/tests/menus.test.tsx › "Esc fecha o menu e devolve o foco ao botão; clicar fora também fecha" | provado |
| CA-2 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-1: no Dia, Detalhes mede ao menos 32 x 32" | provado |
| CA-3 | unitário | apps/web/src/app/css.test.ts › "CA-3: nenhum CSS de domínio define seletor compartilhado e cada um existe em um arquivo só" | provado |
| CA-4 | unitário | apps/web/src/app/css.test.ts › "CA-4: todo CSS de components/ começa com @reference "tailwindcss/theme.css";" | provado |
| CA-5 | visual | localhost: agenda em Dia, Semana e Mês (menus, vazio, carregando, erro, busca, detalhes, exclusão), comparada na `## Comparação com a base` do tarefas.md | conferir |

Notas:
- CA-1 e CA-2 são suítes antigas reaproveitadas: as linhas citam um teste de cada; a suíte inteira (web 209, e2e 25) é registro do implementador, não rerodada aqui.
- Não rodei mutação nem refiz a medição contra a base: só li o registro. No `.next` existente, `.todo-error` sai antes de `.load-error` no mesmo chunk, coerente com o registro.
- Desvio `.load-error`/`.update-error` em `components/estado-de-erro.css`: coerente com a proposta ("ou outro arquivo de components/") e com o AGENTS.md (CSS de componente ao lado do `.tsx`); o CA-3 aceita qualquer arquivo fora de `domains/`. Dependência da ordem de import (`alert.tsx` depois de `todos.css`) é frágil, só a medição a protege.
- Rodada 2: AGENTS.md, DESIGN.md e a skill web-next agora dizem `components/estado-de-erro.css` (importado por `ui/alert.tsx` depois do `todos.css`, ordem importa por causa do `.todo-error`); grep sem afirmação antiga.

Veredito: APROVADO
