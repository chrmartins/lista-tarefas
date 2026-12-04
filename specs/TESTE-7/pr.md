## Commit

feat: painel de detalhes e edição da tarefa na linha (TESTE-7)

- API: a tarefa guarda descrição (até 50.000 caracteres); o PATCH edita título, data, importância e descrição, e o `{ done }` sozinho continua alternando a conclusão
- Web: botão Detalhes abre o painel logo abaixo da tarefa, com a descrição (links http e https), o rodapé com os metadados e a edição com Salvar, Cancelar, contador e aviso antes de descartar
- Mudanças manuais do desenvolvedor (depois das telas): fundo `#161616`, foco de uma linha no campo de nova tarefa, altura do formulário de criação, faixa de dias com 3,5rem e selo "▲", hover do dia aberto, rodapé do painel em 0,86rem e selects com seta SVG
- Specs, evidências e telas da entrega em specs/TESTE-7/

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

## PR

feat: painel de detalhes e edição da tarefa na linha (TESTE-7)

### O que muda

- **API e contratos:** a tarefa ganha `description` opcional (texto aparado, até 50.000 caracteres; vazio some). O POST aceita a descrição. O PATCH passa a aceitar `title`, `plannedDate`, `priority` e `description` em qualquer combinação (ao menos um), aplicados por inteiro ou nada; `{ done }` sozinho segue como antes.
- **Painel de leitura (Dia e Semana):** cada tarefa ganha o botão Detalhes antes do selo de importância. O painel abre logo abaixo da tarefa, só um por vez, com foco gerenciado. Descrição com quebras de linha preservadas, links http e https em nova aba (HTML digitado aparece como texto), rodapé com data planejada, importância e data de criação. Na Semana, Detalhes abre o Dia da tarefa com o painel aberto.
- **Edição:** Editar abre Título, Data planejada, Importância e Descrição (contador a partir de 49.000, limite de 50.000). Salvar envia só os campos alterados; erro (rede, 400, 500) fica no painel sem perder o texto; cliques repetidos enviam um PATCH só. Cancelar e Esc voltam à leitura. Sair com alterações não salvas pede confirmação dentro do painel. Se a data muda, a tela segue a tarefa para o novo dia.
- **Celular:** a faixa de dias rola até o dia aberto (pedido do desenvolvedor, fora dos critérios da spec 03).

### Mudanças manuais do desenvolvedor

Feitas à mão depois das telas aprovadas, em `apps/web/src/app/globals.css` (o selo da faixa está em `apps/web/src/features/todos/day-strip.tsx`). Estão em "Decisões do desenvolvedor" da proposta da spec 02:

- **Fundo `#161616`:** token `--color-backdrop` em `html`, `body` e `.todos-card`; o cartão principal fica preto, como a página.
- **Foco do campo de nova tarefa:** `.todo-form input[type="text"]:focus-visible` de três camadas para um anel só (contorno de 2 px, `outline-offset: -1px`). Contraste de 6,93:1 sobre `#161616` e 3,25:1 sobre o campo.
- **Altura do formulário de criação:** data e importância (`.todo-form input[type="date"]` e `.todo-form select`) com a altura do campo de texto e do Adicionar (`align-self: stretch` e `min-height: 3.2rem`).
- **Faixa de dias:** cada dia com `min-height: 3.5rem` (`.day-strip-day` e `.day-navigation .day-strip-day`); o selo da faixa mostra só "▲" (`day-strip.tsx`, nome acessível inalterado).
- **Hover do dia aberto:** `.day-navigation .day-strip-day[aria-pressed="true"]:hover` em `--color-primary-hover`.
- **Rodapé do painel:** `.todo-details-footer` em `0.86rem` (~11 px) e peso 400, rótulos e valores iguais.
- **Selects com seta:** filtro de importância, mês e importância dos formulários com `appearance: none`, seta SVG própria a 0,9rem da borda e `padding-right: 2,6rem`.

As telas aprovadas foram geradas antes dessas mudanças: o formulário de criação com a nova altura, o foco novo e a faixa de 3,5rem não aparecem nelas. O fundo `#161616` aparece nas telas finais. A verificação completa foi feita depois de todas as mudanças.

### Evidências

Resumo por critério. Os nomes completos dos testes estão em `specs/TESTE-7/*/evidencias.md`.

| Spec | Critério | Tipo | Teste |
|---|---|---|---|
| 01 | CA-1 | integração | `todos.e2e-spec.ts` › "CA-1: POST guarda a descrição aparada…" e "CA-1: POST recusa 50.001 caracteres…" |
| 01 | CA-2 | integração | `todos.e2e-spec.ts` › "CA-2: PATCH aplica um campo ou os quatro…" e "CA-2: PATCH segue as regras da criação…" |
| 01 | CA-3 | integração | `todos.e2e-spec.ts` › "CA-3: PATCH com descrição vazia ou só espaços…" |
| 01 | CA-4 | integração e unitário | `todos.e2e-spec.ts` › "CA-4: PATCH inválido devolve 400…"; `todos.service.spec.ts` › "CA-4: update com campo inválido…" |
| 01 | CA-5 | integração | `todos.e2e-spec.ts` › "CA-5: PATCH { done } sozinho alterna…" (testes de PATCH anteriores sem expectativa alterada) |
| 01 | CA-6 | unitário | `todo.test.ts` (contratos) › "CA-6: descriptionSchema…", "CA-6: criação aceita description…", "CA-6: updateTodoSchema…" e "CA-6: updateTodoSchema recusa…" |
| 02 | CA-1 | componente | `detalhes-leitura.test.tsx` › "CA-1: Detalhes vem antes do selo…" |
| 02 | CA-2 | visual | `telas/02-painel-detalhes/detalhes-fechado-dark-*.png` (aprovado) |
| 02 | CA-3 | componente e e2e | `detalhes-leitura.test.tsx` › "CA-3: botão e título abrem e fecham…"; `jornada-agenda.spec.ts` (passos de abrir e fechar) |
| 02 | CA-4 | componente | `detalhes-leitura.test.tsx` › "CA-4: abrir o painel de outra tarefa fecha o primeiro" |
| 02 | CA-5 | componente e e2e | `detalhes-leitura.test.tsx` › "CA-5: foco no painel ao abrir…"; `jornada-agenda.spec.ts` (Enter e Espaço reais) |
| 02 | CA-6 | componente | `detalhes-leitura.test.tsx` › "CA-6: preserva quebras de linha…" |
| 02 | CA-7 | unitário e componente | `linkify.test.ts` (2 testes "CA-7…"); `detalhes-leitura.test.tsx` › "CA-7: só http e https viram link seguro…" |
| 02 | CA-8 | componente | `detalhes-leitura.test.tsx` › "CA-8: o rodapé mostra a data original…" e "CA-8: concluir a tarefa com o painel aberto…" |
| 02 | CA-9 | componente e e2e | `detalhes-leitura.test.tsx` › "CA-9: na Semana, Detalhes abre o Dia…"; `jornada-agenda.spec.ts` (passo da Semana) |
| 02 | CA-10 | visual | `telas/02-painel-detalhes/detalhes-leitura-dark-*.png` (aprovado) |
| 02 | CA-11 | e2e | `acessibilidade.spec.ts` › "CA-11: o ícone Detalhes e o texto do painel passam AA…" |
| 03 | CA-1 | componente | `detalhes-edicao.test.tsx` › "CA-1: Editar mostra os campos preenchidos…" |
| 03 | CA-2 | componente | `detalhes-edicao.test.tsx` › "CA-2: Salvar envia só os campos alterados…" |
| 03 | CA-3 | componente | `detalhes-edicao.test.tsx` › "CA-3: Cancelar e Esc…" |
| 03 | CA-4 | componente | `detalhes-edicao.test.tsx` › "CA-4: o contador surge a partir de 49.000…" |
| 03 | CA-5 | componente | `detalhes-edicao.test.tsx` › "CA-5: título vazio ou só espaços…" |
| 03 | CA-6 | componente | `detalhes-edicao.test.tsx` › "CA-6: falha de rede, 400 com mensagem e 500…" |
| 03 | CA-7 | componente | `detalhes-edicao.test.tsx` › "CA-7: com o PATCH em andamento…" |
| 03 | CA-8 | componente e e2e | `detalhes-edicao.test.tsx` › "CA-8: fechar ou abrir outra tarefa com edição suja…"; `jornada-agenda.spec.ts` (passo do aviso) |
| 03 | CA-9 | componente e e2e | `detalhes-edicao.test.tsx` › "CA-9: salvar com data nova abre o Dia novo…"; `jornada-agenda.spec.ts` (passo da data) |
| 03 | CA-10 | e2e | `jornada-agenda.spec.ts` (passos de link clicável e persistência após recarregar) |
| 03 | CA-11 | visual | `telas/03-edicao-detalhes/edicao-*-dark-*.png` (aprovado) |

Verificação final (depois de todas as mudanças manuais): build; lint com 0 erros e 4 avisos, o mesmo número da base; typecheck; `pnpm test` com contratos 43, API 53, web 137 e e2e 9 testes; `pnpm test:acceptance` com API 53 e e2e 9; e a jornada `test:qa` com `--repeat-each=2`, com `WEB_PORT=3100 API_PORT=3101`.

### Critérios visuais (aprovados pelo desenvolvedor)

- Spec 02, CA-2 e CA-10: painel fechado e aberto, leitura com descrição longa, no desktop e no celular.
- Spec 03, CA-11: edição (campos, contador, descartar e erro), no desktop e no celular.

Para ver as telas, gere com um diretório novo: `TELAS_DIR=<caminho absoluto> pnpm test:telas`. Para ver o sistema funcionando, rode `pnpm test:qa` (jornada em câmera lenta).

### Decisões

Do desenvolvedor:
- Ícone Detalhes sem descrição em `#8791A6` (o `#5E677A` do card dava 2,31:1 sobre a linha; o novo passa os 3:1).
- Botão Detalhes com contorno; painel sem moldura, só o fundo `#262B3C`.
- Salvar em caramelo; descrição cresce até cerca de 70% da tela antes de rolar; Importância da edição igual à da criação.
- Faixa de dias rola até o dia aberto no celular (fora de escopo, pedido).
- Aviso de descarte inline, com `role="alertdialog"`, sem `window.confirm`.
- Divisão do card em três specs (API, leitura, edição).

Tomadas sem consulta:
- O PATCH envia só os campos alterados.
- Corpo sem chave de edição mantém a mensagem atual (`done é obrigatório…`), para não mudar o teste existente.
- Erro 4xx com `message` também aparece no alerta global dos PATCHs de conclusão e de importância.
- O painel fica dentro do `<li>`, só na visão Dia.
- Só um PATCH com data muda a tarefa de dia no cache; a sessão guarda `moved` para o merge.
- Teste de acessibilidade `acessibilidade.spec.ts` › CA-10 (movimento reduzido) passou a medir contraste em vez de cor exata.

### Pontos de atenção para o revisor

- Tela `edicao-erro` no celular: a mensagem de erro não aparece no quadro, porque a descrição longa ocupa o corpo rolável. A mensagem existe no DOM e é coberta pelo teste de componente; a foto não a mostra.
- O teste de jornada ainda se chama "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)". Ele cobre também os passos de CA-8, CA-9 e CA-10 da spec 03, mas só nos passos, não no nome.
- Em `acessibilidade.spec.ts` foi removida a asserção de cor exata do `.todos-card`, por causa do fundo `#161616`. Não estava listada nas decisões.
- Ressalva não bloqueante: `isTodo` rejeitar `description` que não seja texto não tem teste próprio (a mudança é uma linha).
- **Divergência do CA-10 (tamanho de fonte):** o CA-10 da spec 02 pede descrição a 12 px, mas `.todo-details` e os campos da edição (`.todo-edit`) estão em `1.125rem` = 14,4 px (o `html` tem font-size 80%, então 1rem = 12,8 px). O rodapé está em `0.86rem` ≈ 11 px, conforme o CA-10. O desenvolvedor decide se ajusta o código ou o critério; o texto do CA-10 não foi alterado.

### Dívidas encontradas (sugestões de cards futuros)

- `apps/e2e/tests/jornada-tarefas.spec.ts` usa `.last()` para achar as tarefas criadas; preferir localizar pelo título.
- `apps/e2e/tests/acessibilidade.spec.ts` mede estilos e animação no navegador; avaliar a cobertura certa entre componente e inspeção visual.
- 4 avisos de lint `no-base-to-string` já existentes: `agenda-criacao.test.tsx` (linhas 13, 79, 96) e `agenda-semana.test.tsx` (linha 151). Tipar o mock de fetch ou usar `String(...)`.
- CA-11 mede cores computadas como RGB: os tokens de hover em hex evitam `color-mix` (que vira oklab na medição).
- `text-decoration` atravessa os filhos flex do `li`: só `float` no filho interrompe a propagação em Chromium.
- `getByRole('region')` também casa o Card "Suas tarefas": filtrar por nome `/^Detalhes de/`. O projeto não tem `@testing-library/user-event`: Enter e Espaço em botão só são provados no e2e.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
