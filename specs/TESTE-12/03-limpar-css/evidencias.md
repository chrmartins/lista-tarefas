# Evidências: Remover do globals.css o estilo que os componentes passaram a cobrir

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/menus.test.tsx › "Filtros e mês/ano ficam fechados em menus e abrem logo abaixo do botão" | provado |
| CA-1 | componente | apps/web/src/features/todos/agenda-remanejar.test.tsx › "ignora toque (celular), campos internos, edição suja e PATCH já em voo" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-11: mantém contraste AA de texto, componentes e foco no tema escuro" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-10: elimina movimento sob preferência reduzida e mantém as ações disponíveis" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-2 | e2e | apps/e2e/tests/jornada-agenda.spec.ts › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)" | provado |
| CA-2 | e2e | apps/e2e/tests/pagina-inicial.spec.ts › "a página inicial carrega e enxerga a api pelo rewrite" | provado |
| CA-3 | unitário | apps/web/src/app/css.test.ts › "CA-3: não guarda seletor removido e mantém todo o CSS do arrasto citado no código" | provado |
| CA-4 | unitário | apps/web/src/app/css.test.ts › "CA-4: não tem mais hex soltos que a base e nenhum font-weight acima de 600" | provado |
| CA-5 | visual | localhost: Dia, Semana e Mês, comparando com a base (menus, Detalhes aberto, edição, confirmação de exclusão, aviso, busca; mouse e celular) | conferir |

Notas:
- CA-1 e CA-2 são refatoração: a prova é a suíte antiga, sem diff nos testes existentes (`git status` mostra só `css.test.ts` novo nesta spec; `use-todo-drag.ts` e seus testes sem diff contra a base).
- CA-3: `git diff f5d189e -- globals.css` não toca nenhuma linha com "drag"; o bloco do arrasto está intacto. Sobre o teste: as asserções falhariam com o CSS da base (2417 linhas, `.todo-delete-button`) e com seletor do arrasto removido (cada gancho é checado no CSS e no código). Observação: BASE_LOOSE_HEX = 8 e o arquivo tem 6, então o teste aceita voltar a 8; é o que o CA-4 pede ("não passa da base").
- Removido só declaração duplicada (diff de -87/+5 linhas); a única classe removida inteira, `.todo-delete-button`, não existe em nenhum TSX. `.day-strip-row` mesclada (align-items: stretch, que já vencia) e `#b99b7d` virou `var(--color-primary)` (mesmo valor, `--color-primary: #b99b7d`).
- Acréscimo `--color-ui-danger` no `@theme` (usado por `button.tsx` destructive `hover:text-ui-danger`): token novo, mesmo valor de `--color-danger`; conferir no visual o hover do Excluir (CA-5).
- DESIGN.md coerente: lista `Button` (add, filter, ghost, destructive, icon), `Input`, `Select`, `Textarea`, `Checkbox`, `Alert`, todos presentes em `components/ui/`; nota dos hex soltos atualizada (`#111` nas opções do select).
- Dívida já registrada pelo implementador: `.todo-details-button` com 24 px no toque contra 32 px do DESIGN.md.

Prova de aparência contra a base `f5d189e` (ajuste 4.2): spec Playwright temporária (apagada) despejou `getComputedStyle` de cada elemento e a caixa (`getBoundingClientRect`) em 11 estados (Dia, menus Mês e ano e Filtros, formulário de nova tarefa com erro, detalhes, edição, edição com erro, descarte, confirmação de exclusão, aviso, busca), em 1280 e 375 px, na base (worktree temporário, removido) e no working tree. A estrutura é idêntica (mesmo número de elementos, nenhum só de um lado) e nenhuma caixa mudou, exceto a altura dos glifos « e » (15 para 20 px, dentro de botões de mesmo tamanho). Diferenças de estilo que sobraram, todas deliberadas:
- Todo `Button` (spec 02): `display` block para flex e centralização (`align-items`/`justify-content: center`), sem mudar a caixa do botão; `Salvar` ganha `gap` 5,12 px (só tem texto). Os glifos « » viram bloco (efeito do flex).
- `Button` ghost/destructive: `font-weight` 400 para 600 em `Limpar busca` (glifo ×) e na lixeira (só ícone); `Hoje`: `cursor` default para pointer (o `Button` tem `cursor-pointer`).
- `Input`/`Select` (spec 02): busca com `flex-grow` 1 e `flex-basis` 153,6 px, `Select` da linha com `min-height` 0, Título e Data da edição com `flex-shrink` 0 (`flex-none` do ajuste); nenhuma largura ou altura mudou.
- `Alert` (spec 02): os avisos em parágrafo `Tarefa excluída.` e o erro de salvar da edição passam de cantos retos para raio 6 px (`rounded-control`); as confirmações de exclusão e de descarte ficam retas (`rounded-none`). Fica para o desenvolvedor decidir se esses dois avisos devem voltar a cantos retos.
- Regressão da spec 02 (Título e Data com ~154 px de altura, Data e Importância empilhadas): sumiu.

Rodada 2 (ajuste pós-entrega):
- CA-3: o teste agora se chama "CA-3: não guarda seletor removido e mantém todo o CSS do arrasto citado no código" (nome conferido no código; `BASE_LINES` e a asserção de linhas saíram). Continua falhando com o CSS da base por `.todo-delete-button` e por seletor do arrasto removido.
- Fato (não critério): `globals.css` foi de 2.417 linhas na base `f5d189e` para 2.335 hoje (medido com `wc -l`; 82 a menos). Nenhuma linha do bloco do arrasto foi tocada; `use-todo-drag.ts` sem diff.
- Relatório de aparência contra `f5d189e`: coerente com o código (as classes `flex-none`, `w-auto` e `rounded-none` do ajuste da spec 02 existem). A diferença que sobra para o desenvolvedor decidir (não decidi): "Tarefa excluída." e o erro de salvar da edição (`Alert as="p"`) passam de cantos retos para raio de 6 px; as confirmações ficam retas. Não rodei a comparação de novo.

Veredito: APROVADO
