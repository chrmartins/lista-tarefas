## Commit

feat(web): agenda em faixa de dias e layout compacto (TESTE-5)

Reorganiza a tela da agenda: cabeçalho compacto, barra de navegação e filtros
numa linha, campo de nova tarefa em destaque e lista na largura toda (até ~1200 px).
No Dia, uma faixa mostra a semana do dia aberto com contagem e marca de alta
pendente. Comportamento segue o de antes; a paleta passou a ser só escura (tema claro removido); a ordem do Tab passa
a seguir a ordem visual.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

## PR

TESTE-5: agenda em faixa de dias e layout compacto

### O que muda

Refatoração de layout da agenda, com uma funcionalidade nova (a faixa de dias):

- Cabeçalho só com título e status da API (saem kicker, marca e títulos de seção).
- Barra numa linha: Dia/Semana/Mês à esquerda; filtros, importância e, na ponta, mês/ano à direita. Cantos menos arredondados (6 px; 12 px no cartão).
- Visão Dia: faixa com os 7 dias (seg a dom) da semana do dia aberto. Cada dia mostra
  dia da semana, número, contagem e marca de alta pendente. Clicar abre o dia mantendo
  os filtros. Setas de semana e "Hoje" ficam junto da faixa. A faixa não aparece em Semana e Mês.
- Campo de nova tarefa numa linha, com placeholder "O que você vai fazer na <dia>?".
- Semana em 7 colunas no desktop; Mês na largura toda.
- Celular 375 px: barra em duas linhas (Dia/Semana/Mês e mês/ano em cima; filtros e importância embaixo; seletores com a altura dos botões), faixa com rolagem horizontal contida.
- Paleta: app sempre escuro (tema claro removido por decisão do desenvolvedor), blocos preenchidos e borda #717A8D nos controles; telas só escuras.
- Fontes: pilha do sistema estilo Apple, com Inter por `next/font/google` como fallback. Pesos acima de 600 viraram 600.
- A faixa faz uma GET extra da semana, com a mesma chave de cache da visão Semana. Ela não bloqueia nem altera a lista do dia.

### Decisões

Do desenvolvedor:

- Layout escolhido na opção "faixa de dias", com cabeçalho compacto, barra numa linha e largura de ~1200 px (~94 rem, pois a raiz usa 80%).
- Testes existentes passam sem mudar expectativas, exceto a ordem de Tab (abaixo). Teste novo só para a faixa.
- **Troca de fontes:** a diretriz original de manter as fontes foi substituída por pilha do sistema (SF) com Inter de fallback; títulos na mesma pilha, fonte com serifa removida.
- **Ordem do Tab:** passa a seguir a ordem visual (DOM na mesma ordem). A expectativa de `acessibilidade.spec.ts › CA-12` foi atualizada de propósito; as demais verificações do teste foram mantidas. Mudança intencional de layout, autorizada.
- Botões Dia anterior, Próximo dia, Semana anterior e Próxima semana só com ícone, com o nome atual no `aria-label`. "Hoje" mantém o texto.
- Rótulos "Mês", "Ano", "Nova tarefa", "Data planejada" e "Importância" só para leitor de tela; nomes acessíveis não mudam.
- Na Semana, checkbox e título da tarefa concluída na mesma linha.

Sem consulta:

- Mocks de `fetch` que contam ou sequenciam chamadas passam por `withoutWeekStrip` (`apps/web/src/test-utils.tsx`), por causa da GET extra da semana. Só o preparo mudou; nenhuma expectativa.
- Nomes acessíveis da faixa evitam "hoje", "pendentes", "todas" e "concluídas", para não colidir com localizadores por trecho.

### Critérios de aceite e evidências

| Critério | Tipo | Teste |
|---|---|---|
| CA-1 | componente | `agenda-navegacao`, `todos-ajustes`, `todos-panel`, `todos-race` (só preparo, expectativas intactas) |
| CA-1 | e2e | `jornada-agenda` › "CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)"; `acessibilidade` › CA-3, CA-10, CA-11 |
| CA-2 | componente | `agenda-faixa` › "CA-2: mostra sete botões de segunda a domingo…" |
| CA-2 | e2e | `jornada-agenda` (passo da faixa com sete dias) |
| CA-3 | componente | `agenda-faixa` › "CA-3: marca alta pendente, ignora concluída e atrasadas…" |
| CA-4 | componente | `agenda-faixa` › "CA-4: clicar num dia abre esse dia…" |
| CA-4 | e2e | `jornada-agenda` (passo "clica noutro dia da faixa") |
| CA-5 | componente | `agenda-faixa` › "CA-5: as setas de semana e Hoje movem 7 dias…" |
| CA-6 | componente | `agenda-faixa` › "CA-6: sem faixa nas visões Semana e Mês" |
| CA-7 | componente | `agenda-faixa` › "CA-7: com a consulta da semana %s…" (pendente e erro); "CA-7: criar e concluir atualizam a contagem…" |
| CA-8 | componente | `agenda-faixa` › "CA-8: o placeholder traz o dia da semana aberto…" |
| CA-8 | e2e | `acessibilidade` › "CA-12: opera formulário, filtros e conclusão por teclado no tema escuro" (ordem visual) |
| CA-9 | visual | telas (ver abaixo) |
| CA-10 | visual | telas; sem overflow provado por `acessibilidade` › "CA-3" |
| CA-11 | visual | telas; contraste provado por `acessibilidade` › "CA-11" |

### Critérios visuais (aprovados)

Aprovados pelo desenvolvedor (`Aprovação visual: sim`):

- **CA-9** desktop: cabeçalho compacto, barra numa linha, campo em destaque, até ~1200 px.
- **CA-10** celular 375 px: barra em duas linhas (mês/ano na primeira), faixa rolando, campo e lista embaixo.
- **CA-11** tema escuro único, paleta nova (#212433, #2B3042, #444D61, #B99B7D, #E4DED8; borda #717A8D só nos controles, 3,04:1 sobre #2B3042); contraste provado em `acessibilidade.spec.ts › CA-11` (só escuro); tipografia nova; destaque do dia aberto e marca de alta na faixa.

As telas não vão no git (`specs/*/telas/` está no `.gitignore`). Para ver:

- Antes: `specs/TESTE-5/telas/antes/`
- Depois: `specs/TESTE-5/telas/depois/`
- Comparação lado a lado: `specs/TESTE-5/telas/comparar.html`

Para regerar localmente, use um diretório novo:
`TELAS_DIR=<caminho absoluto>/specs/TESTE-5/telas/depois WEB_PORT=3100 API_PORT=3101 pnpm test:telas`.

### Como ver funcionando

- Jornada em câmera lenta: `WEB_PORT=3100 API_PORT=3101 pnpm test:qa`.
- Testes: `pnpm --filter @lista-tarefas/web exec vitest run src/features/todos/agenda-faixa.test.tsx`; aceite e2e com `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

### Dívidas encontradas (sugestões de cards futuros)

- 4 warnings de lint `no-base-to-string` já existentes: `agenda-criacao.test.tsx` (linhas 13, 79, 96, `init.body`) e `agenda-semana.test.tsx` (linha 151, `url`). Tipar o mock de fetch ou usar `String(...)`.
- `apps/e2e/tests/jornada-tarefas.spec.ts` usa `.last()` para achar as tarefas criadas; preferir localizar pelo título.
- `apps/e2e/tests/acessibilidade.spec.ts` mede estilos e animação no navegador; avaliar cobertura em componente e inspeção visual.
