## Commit

```
feat(todos): busca de tarefas por texto e filtros na agenda (TESTE-11)

- API: GET /api/todos/search?q=&status=&priority= acha tarefas por título ou
  descrição, de qualquer data, sem diferenciar caixa nem acentos (unaccent,
  migração 20261204230000_todo_search_unaccent); % _ e \ valem como texto
- API: status e priority filtram no servidor; 50 resultados, os mais recentes;
  total conta as correspondências já filtradas; contagem e página na mesma
  $transaction RepeatableRead; 400 para entrada inválida, 503 com o banco fora
- Contrato: todoSearchQuerySchema e todoSearchResponseSchema em
  @lista-tarefas/contracts
- Web: campo "Buscar tarefas" na barra das três visões (300 ms de espera,
  Enter envia na hora, × e Esc limpam); resultados só leitura; clicar abre o
  dia da tarefa; o menu Filtros alimenta a busca; falha mantém o texto
- Testes: componente, HTTP e unitários por critério; jornada-agenda.spec.ts
  ganha os passos de busca; acessibilidade.spec.ts ajustado no Tab
- api-nest e testes atualizados; DESIGN.md com o campo de busca
- Specs e evidências em specs/TESTE-11/

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## PR

Busca de tarefas por texto e filtros na agenda (TESTE-11)

Card: TESTE-11. Base: `1020ee0`. Branch `release/TESTE-11`. Specs: `01-api-busca` e `02-busca-na-tela` (ambas aprovadas).

### O que muda

- **API (01):** nova rota `GET /api/todos/search?q=&status=&priority=`, sempre `{ items, total }`. `q` (1 a 200 caracteres, aparado) procura em título e descrição sem diferenciar caixa nem acentos; `%`, `_` e `\` são texto literal. `status` e `priority` filtram no servidor, juntos em E. Devolve até 50 tarefas, as mais recentes, e `total` conta as correspondências já filtradas. Contagem e página rodam na mesma transação `RepeatableRead`. Migração `20261204230000_todo_search_unaccent` cria a extensão `unaccent`; as linhas existentes não mudam. `GET /api/todos` não muda.
- **Contrato (01):** `todoSearchQuerySchema` e `todoSearchResponseSchema` em `@lista-tarefas/contracts`.
- **Tela (02):** campo "Buscar tarefas" sempre à vista, nas três visões, depois de "Filtros". A busca dispara ao digitar, com 300 ms de espera; Enter envia na hora. Mostra "Buscando…", o contador ("N resultados", ou "mostrando 50 de N") e "Nenhuma tarefa encontrada para «texto»". Os resultados são só leitura; clicar num deles abre o dia da tarefa, limpa a busca e leva o foco ao checkbox. "×" e Esc limpam e voltam à agenda. Escolher Dia, Semana ou Mês encerra a busca.
- **Filtros:** o menu "Filtros" passa a alimentar a busca no servidor (não filtra no cliente). Filtro sem resultado mostra a dica para mudar em Filtros.
- **Corridas:** resposta antiga nunca sobrescreve a mais nova; a busca não passa pelo cache da agenda.

Fora do escopo: concluir, editar ou excluir nos resultados; paginação além de 50; busca salva.

### Evidências

| Critério | Tipo | Teste |
|---|---|---|
| 01 CA-1 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-1: acha por título…" |
| 01 CA-2 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-2: %, _ e \\ valem…" |
| 01 CA-3 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-3: status e priority…" |
| 01 CA-4 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-4: 50 itens…" |
| 01 CA-5 | integração | `apps/api/test/todos.e2e-spec.ts` › "CA-5: valida q, status e priority…"; `apps/api/test/banco-indisponivel.e2e-spec.ts` › "CA-5: a busca com q válido dá 503…" |
| 01 CA-6 | integração | `apps/api/test/migracoes.e2e-spec.ts` › "CA-6: aplicar a migração da extensão unaccent…" |
| 01 CA-7 | unitário | `packages/contracts/src/todo.test.ts` › "CA-7: todoSearchQuerySchema…" e "CA-7: todoSearchResponseSchema…" |
| 01 CA-8 | unitário | `apps/api/src/todos/todos.service.spec.ts` › "CA-8: a busca roda contagem e página numa única $transaction RepeatableRead…" |
| 02 CA-1 | componente | `apps/web/src/features/todos/busca-tarefas.test.tsx` › "CA-1: um único GET sai 300 ms depois…", "CA-1: Enter envia na hora…", "CA-1: texto vazio…" |
| 02 CA-2 | componente | `apps/web/src/features/todos/busca-tarefas.test.tsx` › "CA-2: uma linha por tarefa…" |
| 02 CA-3 | componente | `apps/web/src/features/todos/busca-tarefas.test.tsx` › "CA-3: escolher status e importância…" |
| 02 CA-4 | componente | `apps/web/src/features/todos/busca-tarefas.test.tsx` › "CA-4: o contador mostra…" |
| 02 CA-5 | componente | `apps/web/src/features/todos/busca-tarefas.test.tsx` › "CA-5: sem correspondência…", "CA-5: falha da API…", "CA-5: Enter, mudar o texto e mudar o filtro…" |
| 02 CA-6 | componente | `apps/web/src/features/todos/busca-tarefas.test.tsx` › "CA-6: com "ab" e "abc" em voo…" |
| 02 CA-7 | componente | `apps/web/src/features/todos/busca-tarefas.test.tsx` › "CA-7: o "×" limpa…", "CA-7: Esc no campo…", "CA-7: escolher Semana, Mês…", "CA-7: a resposta que chega depois…" |
| 02 CA-8 | componente | `apps/web/src/features/todos/busca-tarefas.test.tsx` › "CA-8: clicar num resultado de outro dia…" |
| 02 CA-9 | visual | conferir no localhost (ver abaixo) |

Jornada: `apps/e2e/tests/jornada-agenda.spec.ts` cobre a busca de ponta a ponta (passos com data, "2 resultados", "1 resultado", vazio, clique no resultado, Esc).

### Visual a conferir

- **02 CA-9** (visual): no localhost, digitar no campo "Buscar tarefas" em Dia, Semana e Mês. Conferir a barra, o "×", as linhas de resultado, o contador, o tema escuro e o toque em 375 px (o campo vai para a linha de baixo, inteiro). O campo fantasma tem placeholder com contraste AA.

### Como ver funcionando

- **Antes de testar:** aplique a migração nova no banco de desenvolvimento (`pnpm --filter @lista-tarefas/api exec prisma migrate deploy`); sem ela, a busca responde 500.

- `pnpm test:qa`: jornada em câmera lenta, com a busca no fim do teste longo de `jornada-agenda.spec.ts`.
- No localhost (`pnpm dev`, porta 3000): digite no campo da barra; use "×" ou Esc para voltar à agenda.

### Decisões

Do desenvolvedor:
- Busca global, no servidor, em rota própria `GET /api/todos/search`; `GET /api/todos` fica igual.
- Título e descrição, sem caixa nem acentos, texto literal e aparado, de 1 a 200 caracteres.
- Status e importância validados em runtime (400), aplicados no servidor, com schema no contrato.
- 50 resultados, mais recentes, com `total` real; contagem e página na mesma transação.
- Campo sempre à vista, disparo ao digitar com 300 ms, Enter na hora, sem botão "Buscar".
- Menu "Filtros" alimenta a busca; nada é filtrado no cliente.
- Resultados só leitura; clicar abre o dia.
- Sem aprovação visual e sem screenshots (a conferência é no localhost).

Tomadas sem consulta (resumo):
- Ordem: data planejada decrescente e `id` decrescente; `status` com valores `pendentes` e `concluidas`; "Todas" é não enviar o parâmetro.
- Parâmetros desconhecidos ignorados, como no `GET /api/todos`.
- `RepeatableRead` para o mesmo instantâneo entre contagem e página.
- `unaccent` no banco (não normalizar em JS), para o `total` sair da mesma transação.
- `q`, `status` e `priority` repetidos dão 400.
- Troca de filtro sem espera; a lista some enquanto "Buscando…".
- Filtros à vista na busca e compartilhados com a agenda; zero resultados mostra a dica.
- Abrir um resultado limpa a busca e foca o checkbox.
- Cache próprio da busca (`gcTime: 0`), fora dos caches da agenda.
- Teste de Tab do `acessibilidade.spec.ts`: só o trecho do campo muda.
- Teste de CA-1 com `advance(299)` sem `await` (relógio falso).

### Dívidas encontradas (sugestões de cards futuros)

- Relógio falso com `shouldAdvanceTime`: um `await` entre o avanço e a conferência dispara o timer antes da hora; a regra já foi para a skill `testes`, mas os testes antigos que usam `await act(...)` nesse ponto podem ser revistos.
- Na 01: a precedência de `q` sobre `status` na mensagem de 400 não tem asserção própria (o CA-5 cobre `status` sobre `priority`).
- Na 02: a proposta cita "CA-12" para o teste de Tab, mas os critérios vão só até CA-9; o número é um rótulo de decisão, sem critério correspondente.
- Dívidas antigas que continuam: `.last()` na `jornada-tarefas.spec.ts`; `acessibilidade.spec.ts` medindo estilo no navegador; 4 avisos `no-base-to-string` em `agenda-criacao.test.tsx` e `agenda-semana.test.tsx`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
