# Cartão do Kanban em tela quase cheia

Card: TESTE-17
Base: fd6aeb4b3599a01d19e60e5580bb0c57054e4121
Aprovação visual: sim

## Contexto

Hoje o cartão (novo ou existente) abre num diálogo de 32rem com a descrição em 6 linhas (`.ui-dialog` no `globals.css`, `card-dialog.tsx`). O desenvolvedor quer escrever a especificação inteira de uma tarefa no cartão; a descrição já aceita 50.000 caracteres, falta espaço. Sem mudança na API, nos contratos nem no banco.

## O que muda

- `components/ui/dialog.tsx` ganha a variante `fullscreen`: margem de 24 px em volta no desktop, tela inteira até 767 px, sem rolagem da página atrás enquanto aberto. Sem a variante, os outros diálogos (confirmações, agenda) ficam como estão.
- `CardDialog` ganha o layout em três faixas: topo fixo (título grande editável, raia, botão Fechar), meio com a descrição ocupando a altura que sobra e rolando por dentro, rodapé fixo (Salvar, Cancelar e, no existente, "Excluir cartão"). A descrição tem largura de linha máxima, centralizada.
- Foco inicial: título no cartão novo; descrição, com o cursor no fim, no existente.
- Ctrl/Cmd+Enter salva.
- `DESIGN.md`, seção "Quadro Kanban": a regra nova e o motivo; a regra antiga do diálogo (foco no título, "Excluir" no rodapé) é reescrita.

## Fora do escopo

Formatação da descrição (markdown, negrito, listas), anexos, checklists, comentários; rota própria do cartão; mudar o cartão como aparece no quadro; qualquer mudança na API, contratos ou banco; mudar os outros usos do `Dialog`.

## Critérios de aceite

- **CA-1** Dado o cartão novo ou existente aberto no desktop (1280 px), quando o diálogo aparece, então ele ocupa a janela menos 24 px de margem em cada lado e é um `dialog` modal nomeado pelo título
- **CA-2** Dado o cartão aberto a 375 px, quando o diálogo aparece, então ele ocupa a janela inteira, sem margem
- **CA-3** Dado o cartão aberto, quando a pessoa olha o topo, então estão à vista o título editável em fonte de título de página, a raia e o botão "Fechar"; no cartão novo a raia é o campo "Raia" e no existente é o nome da raia em texto, sem campo
- **CA-4** Dado uma descrição longa (50.000 caracteres), quando o cartão abre em 1280 e em 375 px, então o topo e o rodapé continuam inteiros dentro da janela, o texto rola dentro da descrição e a descrição ocupa toda a altura entre topo e rodapé
- **CA-5** Dado o cartão aberto, quando a página atrás teria rolagem e a pessoa rola com a roda ou o teclado, então a página não se move; ao fechar a rolagem volta e a posição é a mesma
- **CA-6** Dado o monitor largo (1920 px), quando o cartão abre, então a descrição usa a largura toda do diálogo (só o recuo lateral do miolo)
- **CA-7** Dado o cartão novo, quando abre, então o foco está no título; dado o cartão existente, o foco está na descrição com o cursor depois do último caractere
- **CA-8** Dado o rodapé, quando o cartão é novo, então tem "Salvar" e "Cancelar"; quando é existente, tem também "Excluir cartão" à esquerda, e a confirmação "Excluir este cartão?" continua antes de apagar
- **CA-9** Dado o cartão aberto sem nada digitado, quando a pessoa usa Esc, "Cancelar", "Fechar" ou clica na margem (desktop), então fecha e o foco volta ao botão ou ao cartão que abriu
- **CA-10** Dado algo digitado, quando a pessoa tenta fechar por qualquer um desses caminhos, então aparece "Descartar alterações?" e nada fecha até ela escolher; "Continuar editando" devolve o foco ao último campo
- **CA-11** Dado o cartão aberto com título válido, quando a pessoa aperta Ctrl+Enter ou Cmd+Enter em qualquer campo, então salva como o botão "Salvar" (um envio só, mesmo repetido); com título vazio mostra o erro e não envia; com uma confirmação aberta não salva (acréscimo)
- **CA-12** Dado título vazio ou de 201 caracteres e descrição de 50.001, quando a pessoa tenta digitar ou salvar, então valem os limites de hoje (título 1 a 200, descrição até 50.000) e a mensagem de título vazio continua igual
- **CA-13** Dado qualquer outro uso do `Dialog` (confirmações, agenda), quando abre, então a aparência e o comportamento não mudam: a variante é opt-in e nenhum deles a usa
- **CA-14** Dado o diálogo cheio, quando a pessoa usa Tab e Shift+Tab repetidamente, então o foco circula só dentro do diálogo (ordem: Fechar, Raia/título, descrição, botões do rodapé) e o quadro atrás fica inerte
- **CA-15** Dado cores, tipografia, espaços e bordas do cartão aberto, quando o desenvolvedor confere em 1280 e 375 px com uma descrição longa, então usam só tokens do `DESIGN.md` e ficam legíveis nos temas claro e escuro (visual)

## Direção visual

- **Referências:** nenhuma imagem; mantém o design system atual (`DESIGN.md`).
- **Tokens:** mantém o atual, sem cor nova: painel `--color-surface`, texto `--color-ink`, rótulos `--color-muted`, bordas `--color-line`, fundo escurecido de `.ui-dialog::backdrop`, raio `--radius-sm`, espaços `--space-*`. Título do cartão com o tamanho e o peso do `h2` de página (a mesma classe/token do título "Kanban"). Nenhum contraste novo: os pares são os já usados.
- **Layout:** `fullscreen` = `width/height: calc(100dvw/100dvh - 3rem)` (margem de 24 px); em até 767 px, `100dvw x 100dvh`, sem borda nem raio. Dentro: coluna flex em 3 faixas. Topo: título (Input grande, borda inferior sempre visível) e ao lado o botão Fechar (X, alvo de 44 px no toque); abaixo a raia ("Raia": Select; existente: texto `--color-muted`). Meio: `flex: 1; min-height: 0`; o textarea ocupa a altura, `max-width: 46rem`, centrado, rola por dentro, sem `resize`. Rodapé: Excluir cartão à esquerda, Salvar e Cancelar à direita, com borda superior `--color-line`.
- **Temas:** só o tema escuro, que é o único do app (DESIGN.md, "Superfícies"); nenhum tema claro é criado.

## Decisões do desenvolvedor

- Margem de uns 24 px no desktop, tela inteira até 767 px; topo, meio e rodapé como descritos; largura máxima de leitura na descrição; foco inicial título (novo) ou descrição com cursor no fim (existente); Ctrl/Cmd+Enter salva; página atrás não rola; variante de tela cheia opt-in no `Dialog`.
- Aprovação visual: sim (conferir a 1280 e 375 px com descrição longa).
- Sem screenshots.
- Visual aprovado pelo desenvolvedor, com os ajustes já feitos no código a pedido dele (ver `tarefas.md`, grupo 4). Substitui a decisão anterior "tema único escuro, sem tema claro" (CA-15): o desenvolvedor pediu o tema claro depois; a paleta e as regras estão no `DESIGN.md`.
- CA-6 reescrito: a descrição usa a largura toda do diálogo (substitui a largura máxima de 46rem e o texto centralizado, e a decisão 5 da aprovação da spec).
- Commit do TESTE-17 sem `specs/TESTE-18/` nem `.vscode/`.
- Aprovada com as 5 respostas sugeridas: X de Fechar igual a Cancelar; rodapé com Excluir à esquerda e Salvar/Cancelar à direita; raia só texto no cartão existente; rótulos só para leitor de tela e borda inferior no título; leitura em 46rem.
- CA-15 vale só para o tema escuro (único do app, DESIGN.md "Superfícies"); não criar tema claro.
- Ctrl/Cmd+Enter é acréscimo (CA-11); o "continua valendo" do card estava errado.

## Decisões tomadas sem consulta

- O botão do rodapé passa de "Excluir" para "Excluir cartão" (como o card diz); o "Excluir" da confirmação continua. Os testes que clicam no antigo mudam só o nome.
- Ctrl/Cmd+Enter não existe hoje no cartão (o card diz "continua valendo"): é criado aqui (CA-11).
- Trava de rolagem da página: `overflow: hidden` no `body` enquanto a variante está montada, restaurado ao desmontar.
- Largura de leitura 46rem (cerca de 80 a 90 caracteres) e título grande com borda inferior sempre visível, para ser reconhecido como campo no toque.
- A confirmação de descarte e a de exclusão continuam no lugar das ações do rodapé (como hoje).
- Rodapé e topo fixos por layout flex (só o miolo rola), sem `position: sticky`.
- Rótulos "Título" e "Descrição" ficam como `sr-only` (o nome acessível continua); o título grande dispensa rótulo visível.
- O título do diálogo para o leitor de tela é um `h2` `sr-only` ("Novo cartão"/"Cartão"), que dá o nome ao `dialog`; o título editável (Input grande) é o campo "Título". Assim o nome do diálogo não muda com o que se digita.
- A margem de 24 px é em `px` (`100dvw - 48px`), não `3rem`: o `rem` do app não é 16 px (root a 80%), e 3rem daria 19 px.
- Ordem do Tab segue a visual: Título, Fechar, Raia (novo), Descrição, rodapé; o card lista "Fechar" primeiro, mas isso exigiria reordenar com CSS.
- Teste antigo: o passo da jornada que editava o título do cartão existente agora clica no título antes de digitar (o foco inicial é a descrição); `caminhosDeFechar` (helper) ganhou o caminho "Fechar", e os testes antigos "CA-4/CA-5" passam a cobri-lo. "Continuar editando" devolve o foco ao último campo editado (o `onChange` também marca o campo).
- O e2e de Tab (`acessibilidade.spec.ts`) não precisou mudar.
