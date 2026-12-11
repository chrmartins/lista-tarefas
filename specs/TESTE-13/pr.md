## Commit

style(todos): tira o fundo azul da lista de tarefas no Dia (TESTE-13)

No Dia, as linhas das tarefas ficam sobre o fundo escuro da página, sem bloco
azul, separadas por um fio fino. O hover da linha no Dia vira cinza neutro
(`#262626`); Semana, Mês, busca e menus seguem com o azul atual. O painel de
Detalhes não muda.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## PR

Tirar o fundo azul da lista de tarefas no Dia (TESTE-13)

**O que muda**

- No Dia, a lista e cada linha de tarefa ficam sem fundo próprio: a lista aparece direto sobre o cartão escuro, separada por um fio fino.
- O fundo `#2B3042` sai da regra base `.todo-item` e passa a valer só na Semana (`.week-day-list .todo-item`), que segue igual.
- O esqueleto de carregamento do Dia perde o azul.
- Os cantos das linhas do Dia ficam retos, então o hover também é faixa reta.
- No Dia, o hover da linha vira cinza neutro (`#262626`, `--color-ink` a 8% sobre `--color-backdrop`). Semana, Mês, busca e menus seguem com o azul (`--color-surface-hover`).
- `DESIGN.md`: as regras "Superfícies" e a da lista (sem bloco no Dia) foram reescritas.
- Sem migração e sem mudança de comportamento.

**Evidências**

| Critério | Tipo | Teste |
|---|---|---|
| CA-1 linhas e lista sem fundo próprio | e2e | `acessibilidade.spec.ts` › "CA-1: a lista e as linhas do Dia não têm fundo próprio, só o do cartão escuro" |
| CA-1 (passo da jornada) | e2e | `jornada-tarefas.spec.ts` › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" › "a linha não tem fundo azul e as ações continuam à vista" |
| CA-2 separador entre linhas | e2e | `acessibilidade.spec.ts` › "CA-2: cada linha depois da primeira tem borda superior de 1 px visível" |
| CA-3 contraste sobre o fundo real | e2e | `acessibilidade.spec.ts` › "CA-3: textos, ícones, selos, caixa e foco passam AA contra o fundo escuro real" |
| CA-4 ações existentes sem mudança | e2e | `jornada-tarefas.spec.ts` › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" (e suítes de componente existentes, sem alteração) |
| CA-5 confirmação de exclusão (AA) | e2e | `acessibilidade.spec.ts` › "CA-5: a confirmação de excluir passa AA contra o fundo escuro real" |
| CA-6 Semana com fundo opaco | e2e | `acessibilidade.spec.ts` › "CA-6: na Semana as linhas continuam com fundo opaco" |
| CA-9 hover neutro no Dia, Semana continua azul | e2e | `acessibilidade.spec.ts` › "CA-9: o hover da linha do Dia é cinza neutro, diferente do azul; na Semana continua o azul" |
| CA-10 contraste AA no hover do Dia | e2e | `acessibilidade.spec.ts` › "CA-10: no hover do Dia, textos e ícones passam AA contra o fundo real do hover" |

Critérios: 8 não visuais provados (CA-1 a CA-6, CA-9 e CA-10); 2 visuais a conferir (CA-7 e CA-8).

Suítes: web 199, api 88, e2e 18 (aceite e jornada com repetição 2), todas passando sem mudar as expectativas antigas. Único teste antigo ajustado: o do ícone Detalhes e do foco (`acessibilidade.spec.ts`), que agora mede contra o fundo sólido real; a expectativa é a mesma. O teste antigo "CA-11: mantém contraste AA…" também mede a borda da caixa de marcar contra o fundo sólido real (antes media contra a linha transparente, isto é, preto); provado: com a borda escurecida a `#5f5f5f`, a medição antiga passa e a nova falha.

**Conferir no localhost (visuais)**

- CA-7: no Dia, passar o mouse sobre uma linha; o hover (cinza neutro `#262626`, `--color-ink` a 8% sobre `--color-backdrop`) deve continuar legível e, na primeira e na última linha, virar faixa reta. Semana, Mês, busca e menus seguem azul.
- CA-8: no Dia, recarregar (esqueleto sem azul) e arrastar uma tarefa (slot tracejado visível sobre o fundo escuro).

**Decisões do desenvolvedor**

- Tirar o fundo azul da lista do Dia; o separador entre tarefas continua; tudo legível; comportamento igual.
- Respostas sugeridas aprovadas (1 a 5): o esqueleto do Dia perde o azul; busca, painel de Detalhes aberto, Semana e Mês não mudam.
- Ajuste 5 (pedido do desenvolvedor depois da entrega): no Dia, o hover da linha vira cinza neutro (`#262626`, `color-mix` de `--color-ink` a 8% com `--color-backdrop`), não o azul; Semana, Mês, busca e menus mantêm o azul. Substitui a resposta "hover da linha continua" das respostas 1 a 5.

**Decisões tomadas sem consulta**

- Só o Dia muda; Semana e Mês ficam como estão.
- Separador em `line 40%` misturado com `--color-backdrop` (antes, com a superfície).
- Cantos retos nas linhas do Dia. Na base, só a primeira, a última e a única linha tinham cantos de 6 px, por causa do bloco; sem o bloco, essas declarações saíram. Conferir o hover no localhost.
- Resultados da busca (`.search-results`) mantêm o fundo: são outra superfície, só leitura.
- Painel de Detalhes aberto mantém `#262b3c`; o slot do arrasto mantém `--color-canvas`.

**Dívidas encontradas**

Nenhuma nova encontrada neste card.

**Como ver**

- Jornada em câmera lenta: `pnpm test:qa`.
- Tela: `pnpm dev` e abrir `http://localhost:3000`, na visão Dia.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
