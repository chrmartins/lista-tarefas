# Tirar o fundo azul da lista de tarefas no Dia

Card: TESTE-13
Base: f527f86b85fad946c2317e02adade60c70eaf26a
Aprovação visual: não

## Contexto

Na visão Dia, cada linha de "Minha lista" tem `background: var(--color-surface)` (`#2B3042`, azulado), então a lista parece um bloco azul sobre o fundo `#161616`. O dono quer as tarefas direto sobre o fundo escuro da página, mantendo o separador fino entre elas. O fundo vem de `.todo-item` em `apps/web/src/app/globals.css` (regra base, ~linha 855); a mesma classe é usada na Semana (`.week-day-list .todo-item`, dentro de colunas `--color-canvas`), por isso a regra base não pode simplesmente sair.

## O que muda

- Só na visão Dia: a linha da tarefa (`ul.todo-list` > `li.todo-item`) fica com fundo transparente, sobre o cartão `--color-backdrop`.
- O separador fino entre linhas (`.todo-list > .todo-item + .todo-item`, hoje `color-mix(line 40%, surface)`) continua visível sobre o fundo escuro; ajuste a mistura se ela ficar invisível.
- A Semana mantém o fundo atual das linhas: mover o `background: var(--color-surface)` da regra base `.todo-item` para o escopo da Semana (`.week-day-list .todo-item`), em vez de duplicar e sobrescrever. Não deixar declaração órfã (ex.: cantos arredondados do bloco que só existiam para o fundo; confira se ainda servem ao hover e ao slot do arrasto antes de tirar).
- `acessibilidade.spec.ts`, teste "o ícone Detalhes e o texto do painel passam AA e o foco do botão é visível": lê `getComputedStyle(li).backgroundColor` direto; com a linha transparente ele mediria contra preto. Passa a medir contra o fundo sólido real (mesma lógica do `solidBackground` do CA-11).
- `DESIGN.md`: atualizar as regras "Lista num bloco único…" e "Tema único escuro… tarefas e blocos em #2B3042" (ver "Conflito com o DESIGN.md").

## Conflito com o DESIGN.md

- "Superfícies": "tarefas e blocos em `#2B3042`… as tarefas aparecem como blocos sobre o fundo". Conflita no Dia: o card (decisão do dono) vence; a regra é reescrita para "No Dia as tarefas ficam direto sobre o fundo; a superfície `#2B3042` fica para campos, faixa de dias, Semana, Mês e busca".
- "Lista num bloco único com separadores finos, cantos de 6 px só no bloco": o separador fica; "bloco" deixa de existir no Dia (sem fundo, os cantos do bloco só aparecem no hover). Reescrever a regra.
- "Contraste AA… medidos contra o fundo sólido real": segue valendo; o fundo real da linha passa a ser `#161616`.
- Sem conflito com: ações sempre à vista no Dia, grade da linha, ordem do HTML, hover só em `(hover: hover)`, regras do arrasto (o slot tracejado e a ficha não dependem do fundo da linha).

## Fora do escopo

- Semana, Mês, faixa de dias, campo "Nova tarefa", resultados da busca (`.search-results`), ficha de arrasto, painel de Detalhes aberto (fundo próprio `#262b3c`): não mudam (ver perguntas respondidas por sugestão em "Decisões tomadas sem consulta").
- Mudar paleta, tokens ou a cor do separador além do necessário para continuar visível.
- Comportamento: nenhum.

## Critérios de aceite

- **CA-1** Dado a visão Dia com tarefas, quando a página carrega, então a lista e cada linha de tarefa têm fundo transparente (nenhuma cor de fundo própria) e o fundo sólido por trás delas é o do cartão/página escuro, não o azul da superfície.
- **CA-2** Dado a visão Dia com duas ou mais tarefas, quando a lista aparece, então cada linha depois da primeira tem borda superior de 1 px visível, de cor diferente do fundo da página.
- **CA-3** Dado a visão Dia sobre o fundo escuro, quando medimos o contraste contra o fundo sólido real, então o título (pendente e concluída), o selo de atraso, o ícone Detalhes, a lixeira e o texto de cada selo de importância passam AA (texto 4,5:1; ícone e borda de controle 3:1), a borda da caixa de marcar passa 3:1 contra o fundo da lista, e o anel de foco do teclado passa 3:1.
- **CA-4** Dado o Dia, quando a pessoa marca/desmarca, abre Detalhes, edita, exclui (com confirmação e Desfazer), muda a importância ou arrasta a tarefa para outro dia, então tudo funciona como antes (as suítes existentes passam sem mudar o que esperam).
- **CA-5** Dado a confirmação "Excluir esta tarefa?" aberta abaixo da linha no Dia, quando medimos o contraste dos textos e botões contra o fundo sólido real, então passam AA (acréscimo).
- **CA-6** Dado a visão Semana (e o Mês), quando a página carrega, então as linhas da Semana continuam com fundo opaco como hoje: a mudança não vaza para outra visão (acréscimo).
- **CA-7** Dado o Dia com o mouse sobre uma linha, quando há hover, então a linha mostra o cinza neutro discreto do ajuste 5 (não o azul), em faixa reta; a prova mensurável está no CA-9 e no CA-10 (visual)
- **CA-9** Dado o Dia com o mouse sobre uma linha (`page.hover`), quando medimos o fundo do hover, então tem alfa > 0, é neutro (canais R, G, B praticamente iguais, diferença pequena) e é diferente de `--color-surface-hover`; e, na Semana, o hover da linha continua `--color-surface-hover` (ajuste 5).
- **CA-10** Dado o Dia com o mouse sobre uma linha, quando medimos o contraste contra o fundo REAL do hover (composto sobre o fundo sólido), então o título pendente e o concluído (4,5:1), o selo e os ícones Detalhes e lixeira (3:1) e o texto "Atrasada desde" (4,5:1) passam AA (ajuste 5).
- **CA-8** Dado o Dia, quando a lista carrega e a linha entra, então o esqueleto de carregamento acompanha a lista sem bloco azul e o slot tracejado do arrasto continua visível sobre o fundo escuro (visual).

## Decisões do desenvolvedor

- Tirar o fundo azul da lista do Dia; separador entre tarefas continua; tudo legível; comportamento igual (card TESTE-13).
- Spec aprovada com as respostas sugeridas 1 a 5: ~~hover da linha continua~~ (substituída pela decisão do ajuste 5, abaixo); esqueleto do Dia perde o azul; busca, painel de Detalhes aberto, Semana e Mês não mudam.

- Ajuste 5 (depois da entrega): no Dia, o hover da linha volta a ficar azul (`#363a4b`); trocar só no Dia por um cinza neutro discreto derivado dos tokens (ex.: mistura pequena de `--color-ink` com `--color-backdrop` via `color-mix`). Semana, Mês, busca e menus mantêm o hover atual. Texto, ícones e "Atrasada desde" mantêm AA sobre o novo fundo; hover só em `@media (hover: hover) and (pointer: fine)`. Substitui a decisão "hover da linha continua" das respostas 1 a 5.

## Decisões tomadas sem consulta

- Só o Dia muda (o card diz "na visão Dia"); Semana e Mês ficam como estão.
- ~~O hover da linha (`--color-surface-hover`) fica; sugestão: cinza neutro.~~ Substituída pelo ajuste 5 (o dono achou azulado).
- Esqueleto de carregamento (`.skeleton-row`) segue a lista: sem fundo azul no Dia (mesma linha, mesmo visual). Se for visto na Semana ele continua como está se o implementador não conseguir separar sem custo; registrar.
- Resultados da busca (`.search-results`, bloco `--color-surface`) não mudam: é outra superfície, só leitura, o card não a cita.
- Painel de Detalhes aberto mantém `#262b3c` (é um painel, não a linha) e o slot do arrasto mantém `--color-canvas`.
- Prova por e2e de alfa do fundo e da borda (sem cor exata) e de razão de contraste, conforme pedido do orquestrador; cor exata e hover ficam `(visual)`.
- O teste antigo de Detalhes/foco (acessibilidade.spec.ts) muda só a origem do fundo medido (de `li.backgroundColor` para o fundo sólido real); a expectativa (>= 3) é a mesma.
- Linhas do Dia ficam com cantos retos (`border-radius: 0`) e sem os cantos de bloco do primeiro/último item (órfãos sem o fundo); o hover passa a ser faixa reta. Separador: `line 40%` misturado com `--color-backdrop`.
- Ajuste: o teste antigo "CA-11: mantém contraste AA…" media a borda da caixa contra `check.parentElement` (agora transparente = preto) e passava por engano; passou a medir contra o primeiro ancestral com alfa > 0 (`solidBackground`), mesma expectativa (>= 3). Defeito de prova deixado pelo próprio card.
