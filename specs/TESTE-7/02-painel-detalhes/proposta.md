# Painel de detalhes na linha da tarefa (leitura)

Card: TESTE-7
Base: c7bd991f07fe85f236bf8d58c0407617dd9244ca
Aprovação visual: sim

## Contexto

A tarefa só mostra título, conclusão e importância. O card pede um painel que abre na própria linha (sem modal) com a descrição livre, com links, e um rodapé com os metadados. Esta spec entrega o botão Detalhes e o painel em **modo leitura**; a edição vem na spec 03. A API já guarda `description` (spec 01).

## O que muda

- `todos-panel.tsx`: cada tarefa da lista (Dia e Semana) ganha o botão de ícone "Detalhes" logo antes do selo de importância, com nome acessível `Detalhes de <título>` ou `Detalhes de <título> (com descrição)`, `aria-expanded` e `aria-controls`. A folha com linhas vem com uma seta (para baixo fechado, para cima aberto), decorativa (`aria-hidden`).
- Clicar no título (o texto direto do `<li>`, que continua assim) abre os detalhes; cliques no checkbox, no selo e no botão não contam.
- Painel logo abaixo da tarefa, dentro do `<li>`, alinhado com o título, só na visão Dia. Só um painel aberto por vez. Ao abrir, o foco vai para o painel; ao fechar, volta ao botão Detalhes.
- Na visão Semana o botão Detalhes abre a visão Dia na data da tarefa, com o painel dela já aberto.
- Conteúdo: descrição em leitura (12 px, entrelinha 1,55, quebras de linha preservadas, links `http://` e `https://` clicáveis em nova aba com `rel="noopener noreferrer"`, montados na exibição; o resto é texto puro) ou "Sem descrição." Rodapé fixo, 11 px: data planejada, importância, "Criada em <data>" (o botão Editar entra na spec 03).
- Altura máxima do painel cerca de 70% da tela; a descrição rola por dentro e o rodapé continua visível. Fundo `#262B3C`, linha fina de separação.
- `isTodo` em `use-todos.ts` aceita `description` opcional (texto); descrição que não seja texto invalida a tarefa como qualquer outro campo.
- Os testes atuais que localizam o título por `getByText(..., { selector: 'li' })` seguem valendo (o título continua texto direto do `<li>`).

## Fora do escopo

- Editar título, data, importância e descrição (spec 03), campo de descrição no formulário de criação, painel na visão Mês, Markdown, persistência.

## Critérios de aceite

- **CA-1** Dada a lista no Dia ou na Semana, quando uma tarefa é exibida, então ela tem o botão "Detalhes de <título>" antes do selo de importância, e, se tiver descrição, o nome acessível é "Detalhes de <título> (com descrição)"; sem descrição, não leva o sufixo
- **CA-2** Dado o botão Detalhes, quando a tarefa não tem descrição ou tem, então a folha aparece em `#8791A6` ou em caramelo `#B99B7D`, com seta para baixo (fechado) ou para cima (aberto), sobre a linha e no hover (visual)
- **CA-3** Dado o Dia com tarefas, quando a pessoa aciona Detalhes ou clica no título, então abre o painel logo abaixo da tarefa com `aria-expanded="true"` no botão e `aria-controls` apontando para o painel; acionar de novo ou clicar no título fecha (`aria-expanded="false"`); clicar no checkbox, no selo ou no botão não é "clique no título"
- **CA-4** Dado um painel aberto, quando a pessoa abre o de outra tarefa, então o primeiro fecha e só um fica aberto
- **CA-5** Dado o painel que abre, quando acaba de abrir, então o foco está no painel (`tabindex="-1"`, nome acessível "Detalhes de <título>"), e ao fechar o foco volta ao botão Detalhes dessa tarefa; por teclado, Tab chega ao botão e Enter ou Espaço o aciona
- **CA-6** Dada uma tarefa com descrição, quando o painel abre, então mostra o texto com as quebras de linha preservadas; sem descrição mostra "Sem descrição."; HTML digitado (ex.: `<b>x</b>`, `<script>`, `<img onerror>`) aparece como texto literal, sem virar elemento
- **CA-7** Dada uma descrição com endereços, quando o painel abre, então `http://` e `https://` viram link com `target="_blank"` e `rel="noopener noreferrer"`, a pontuação final (`.`, `,`, `)`) fica fora do link, e `javascript:`, `mailto:`, `ftp:`, `data:` e endereços sem esquema ficam como texto simples
- **CA-8** Dado o painel aberto, quando o rodapé é exibido, então mostra data planejada (a original, também em tarefa atrasada), importância e "Criada em <data>"; trocar a importância pelo selo da linha ou concluir a tarefa com o painel aberto atualiza o rodapé sem fechar o painel
- **CA-9** Dada a visão Semana, quando a pessoa aciona Detalhes de uma tarefa, então a visão passa a Dia na data da tarefa com o painel dela já aberto e o foco nele; a Semana não mostra painel
- **CA-10** Dada a tarefa de descrição longa, quando o painel abre no desktop e no celular, então a fonte é 12 px com entrelinha 1,55, o rodapé é 11 px e fixo, o painel tem no máximo ~70% da altura da tela, a descrição rola por dentro com o rodapé visível, o fundo é `#262B3C` com linha fina, a linha mantém os cantos de 6 px e não há estouro horizontal em 375 px (visual)
- **CA-11** Dado o tema escuro, quando o ícone Detalhes (nos dois estados, na linha e no hover) e o texto do painel são medidos, então passam AA (3:1 no ícone, 4,5:1 no texto) e o foco do botão é visível (e2e de acessibilidade, razão de contraste, nunca cor exata)

## Decisões do desenvolvedor

- Ver 01 (cor do ícone sem descrição `#8791A6` com contraste calculado, divisão em 3 specs, aviso de descarte inline).
- Aprovação visual: sim (pedida no card).
- Ajuste visual: botão Detalhes com contorno (borda 1 px `#7B8498`, tom final aprovado depois das telas: 3,49:1 na linha, 3,00:1 no hover, 3,75:1 no painel, cantos 6 px, alvo mínimo 24 × 24 px, ícones de 15 px; painel aberto: borda `#B99B7D`); painel sem moldura, só o fundo `#262B3C` e um traço de 1 px no topo.
- Fundo do app (mudança manual do desenvolvedor, depois das telas): token `--color-backdrop: #161616` em `html`, `body` e `.todos-card`; o cartão principal passa a ser preto como a página.
- Formulário de nova tarefa (mudança manual do desenvolvedor, depois das telas; fora do escopo do painel): a data e a importância (`.todo-form input[type="date"]` e `.todo-form select`) passam a ter a mesma altura do campo de texto e do Adicionar (`align-self: stretch` e `min-height: 3.2rem`, no lugar de `align-self: center`). Mantido.
- Foco do campo de nova tarefa (mudança manual do desenvolvedor, fora do escopo do painel): `.todo-form input[type="text"]:focus-visible` passa de três camadas (borda, halo `box-shadow` e contorno de 3 px afastado) para um anel só: `border-color: var(--color-focus); box-shadow: none; outline: 2px solid var(--color-focus); outline-offset: -1px`. `--color-focus` (`#b99b7d`) dá 6,93:1 sobre `#161616` e 3,25:1 sobre o campo (`#444d61`); o CA-11 de `acessibilidade.spec.ts` (contorno ≥ 2 px, contraste ≥ 3:1) segue passando. Mantido.
- Faixa de dias (mudança manual do desenvolvedor, fora do escopo do painel): cada dia com `min-height: 3.5rem` (~45 px), dia da semana e número à esquerda, contagem e selo à direita (`grid-template-areas`); regra `.day-navigation .day-strip-day` para vencer o padding genérico; no celular os dias têm 5,6rem. Em `day-strip.tsx` o selo da faixa mostra só "▲" (nome acessível inalterado; no Mês segue "▲ alta"). Mantido.
- Dia aberto da faixa (mudança manual do desenvolvedor): `[aria-pressed="true"]` com hover próprio em `--color-primary-hover` (`#C0A68C`). Mantido.
- Rodapé do painel (mudança manual do desenvolvedor): rótulos e valores no mesmo tamanho e peso, `0.86rem` (~11 px) e peso 400, como a direção visual pedia. Mantido.
- Selects com seta (mudança manual do desenvolvedor): filtro de importância, mês, importância do formulário e da edição com `appearance: none`, seta própria em SVG a 0,9rem da borda e `padding-right: 2,6rem`. Selos de importância das tarefas inalterados. Mantido.
- DIVERGÊNCIA do CA-10 (o desenvolvedor decide depois): o CA-10 pede descrição de 12 px e rodapé de 11 px. Valores reais no `globals.css` (raiz `html` em 80% = 12,8 px, então 1rem = 12,8 px): `.todo-details` (descrição) `font-size: 1.125rem` = 14,4 px; campos da edição (`.todo-edit` input/textarea/select) `1.125rem` = 14,4 px; rótulos da edição `0.6875rem` = 8,8 px; rodapé `0.86rem` = 11 px (confere com o CA-10). Ou seja, só a descrição e os campos da edição divergem (14,4 px em vez de 12 px); ajustes de tamanho pedidos por ele em conversa. Texto do CA-10 não alterado.
- Consequência (calculada pelo implementador, sem trocar cor): todos os pares da spec ficam sobre a linha (`#2B3042`) ou o painel (`#262B3C`), não sobre o cartão, e seguem os mesmos valores (borda do Detalhes 3,49:1 / 3,00:1 / 3,75:1; ícone 4,13:1; descrição 10,5:1; rodapé 5,1:1; link 5,4:1). Sobre o cartão `#161616`: texto `#E4DED8` 13,6:1, `#939DA3` 6,5:1, borda dos controles `#717A8D` 4,2:1; nada reprovou. A linha e o painel, que antes eram mais claros que o cartão `#212433`, agora destacam-se mais (1,38:1 e 1,29:1 contra `#161616`; são superfícies, sem exigência de contraste).

## Decisões tomadas sem consulta

- O painel fica dentro do `<li>` (que passa a quebrar linha) para mover junto com a tarefa e manter o DOM na ordem visual; só na visão Dia, porque a Semana abre o Dia.
- O clique no título é tratado no `<li>` só quando o alvo é o próprio `<li>`, para o título continuar texto direto do `<li>` (convenção dos testes atuais); o caminho por teclado é o botão Detalhes.
- Foco no painel com `tabindex="-1"` e `role="region"` com nome "Detalhes de <título>".
- Link: `https?://` até espaço, sem pontuação final; não há tentativa de reconhecer "www." sem esquema.
- "Criada em" formatada em pt-BR a partir de `createdAt`.
- A pergunta de descartar não existe aqui (sem edição); entra na spec 03.
- `aria-controls` só aponta para o painel enquanto ele existe (aberto), para não referenciar um id ausente.
- Painel com `float: left` (sem efeito no layout flex): impede que o risco da tarefa concluída atravesse o texto do painel.
- Sem hover próprio no botão Detalhes (só o da linha), para os contrastes calculados (3,55:1 / 4,3:1) valerem.
- CA-5 por teclado: o componente prova que é `<button>` nativo (o jsdom não traduz Enter/Espaço em clique); Enter e Espaço reais são provados na jornada e2e.
- CA-8 "concluir": o rodapé não tem campo de conclusão; o teste prova que concluir com o painel aberto não o fecha.
- `acessibilidade.spec.ts › CA-10` (movimento reduzido, spec TESTE-2) conferia a cor exata do cartão; passou a medir o contraste de textos e bordas sobre o cartão (mesmo nome, sem mudança em evidências).
- Telas em `telas/02-painel-detalhes/` (subpasta da spec, dentro da pasta do card).

## Direção visual

- **Referências:** o card diz "mantém a atual" (paleta escura, cantos de 6 px, fonte do sistema); o app é só escuro.
- **Tokens:** (fundo do app e do cartão: `#161616`, ver Decisões do desenvolvedor) painel `#262B3C` (levemente mais escuro que a linha `#2B3042`), separado por 1 px de linha fina. Descrição em `--color-ink` `#E4DED8` (≈10:1 no painel). Rodapé em `--color-muted` `#939DA3` (≈5,1:1 no painel, AA para 11 px). Links em caramelo `#B99B7D` sublinhado (≈5,4:1 no painel) e foco `--color-focus`. Ícone sem descrição `#8791A6` (4,13:1 na linha, 3,55:1 no hover) e com descrição `#B99B7D` (5,0:1 na linha, 4,3:1 no hover). Tipografia: fonte do sistema, descrição 12 px com entrelinha 1,55, rodapé 11 px. Borda do botão Detalhes `#7B8498` 1 px (3,49:1 na linha `#2B3042`; 3,00:1 no hover `#363A4B`; 3,75:1 no painel `#262B3C`; o tom mais escuro perto de `#8791A6` que passa 3:1 nos três) e `#B99B7D` com o painel aberto (5,0:1 / 4,3:1); botão 24 × 24 px no mínimo, ícones de 15 px. Painel sem moldura: só fundo e traço de 1 px no topo (`--color-line`). Raio 6 px na linha, no botão e no painel. Densidade compacta: recuo do painel alinhado ao título.
- **Layout:** de cima para baixo, dentro do `<li>`: linha da tarefa (checkbox, título, atrasada, Detalhes, selo) e, aberto, o painel com a descrição (rola, no máximo ~70% da altura da tela) e o rodapé fixo (data, importância, criada em). Em 375 px o rodapé quebra em linhas sem estourar.
- **Temas:** só o escuro, como o app.
