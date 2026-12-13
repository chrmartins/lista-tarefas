# Cartões: criar, ler, editar e excluir pelo diálogo

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904
Aprovação visual: não

## Contexto

O quadro (05) mostra cartões só para leitura. Esta spec liga a tela aos endpoints de cartão (04): cada raia ganha "Novo cartão", e clicar num cartão abre a mesma tela (um diálogo) preenchida, para ler, editar e excluir. Mover cartões vem na 07 e 09.

## O que muda

- Componente de base `components/ui/dialog.tsx`: diálogo modal sobre o elemento nativo `<dialog>` (`showModal`: foco preso, fundo inerte, Esc), com clique fora que fecha e hooks para interceptar o fechamento. Estilo em `kanban.css` ou no `globals.css` conforme o uso.
- `domains/kanban/cartao/`: `card-dialog.tsx` (título, descrição, Salvar, Cancelar e, ao editar, Excluir com confirmação), `use-card-draft.ts` (rascunho, sujo ou limpo, validação) e `card-item.tsx` (o cartão como botão que abre o diálogo).
- `Novo cartão` (botão fantasma no pé de cada raia, sempre à vista): abre o diálogo em branco com foco no título; "Salvar" cria no fim daquela raia; ao fechar o foco volta ao botão.
- Clicar num cartão abre o diálogo preenchido; ao fechar o foco volta ao cartão.
- Cancelar, Esc e clique fora fecham sem salvar; se algo foi digitado ou mudado, perguntam antes de descartar ("Descartar alterações?", mesmo padrão da agenda).
- Excluir (só no diálogo de um cartão existente): confirmação "Excluir este cartão?" dentro do diálogo, com foco em Cancelar; Esc cancela só a confirmação.
- Ações otimistas com retorno ao estado anterior e mensagem visível (`role="alert"` sobre o quadro) quando o servidor recusa.
- Jornada e2e `jornada-kanban.spec.ts` ganha os passos de cartão.

## Fora do escopo

- Menu do cartão e mover (07), arrastar (09).
- Prévia da descrição no cartão; links clicáveis; anexos; etiquetas.
- Desfazer a exclusão.

## Critérios de aceite

- **CA-1** Dado o quadro, quando se ativa "Novo cartão" de uma raia, então abre um diálogo modal (`role="dialog"`, `aria-modal`, nome acessível) com título e descrição em branco e o foco no título
- **CA-2** Dado o diálogo de novo cartão com um título válido, quando se aciona "Salvar", então o cartão aparece na hora no fim daquela raia, o diálogo fecha, o foco volta ao botão "Novo cartão" daquela raia e, ao recarregar, o cartão continua lá
- **CA-3** Dado o diálogo de cartão, quando o título está vazio ou só tem espaços, então "Salvar" mostra o erro e nada é enviado; o título aceita até 200 caracteres e a descrição até 50.000; título e descrição vão aparados e a descrição vazia é enviada como ausente
- **CA-4** Dado o diálogo de novo cartão sem nada digitado, quando se aciona "Cancelar", aperta Esc ou clica fora, então fecha sem criar nada e o foco volta ao botão "Novo cartão"
- **CA-5** Dado o diálogo com algo digitado (novo cartão) ou alterado (cartão existente), quando se aciona "Cancelar", aperta Esc ou clica fora, então aparece "Descartar alterações?"; "Descartar" fecha sem salvar e "Continuar editando" mantém tudo o que foi escrito e devolve o foco ao campo
- **CA-6** Dado um cartão, quando se clica nele, então abre o mesmo diálogo preenchido com o foco no título; ao editar e salvar, o cartão muda na hora e, ao recarregar, continua alterado; ao fechar o foco volta ao cartão
- **CA-7** Dado o diálogo de um cartão existente, quando se aciona "Excluir", então aparece "Excluir este cartão?" com o foco em "Cancelar"; "Excluir" apaga o cartão (some da raia e a contagem diminui) e fecha o diálogo, "Cancelar" ou Esc fecham só a confirmação
- **CA-8** Dado que a API recusa a criação, a edição ou a exclusão (400, 404 ou falha de rede), quando a ação é feita, então o estado volta ao de antes e aparece uma mensagem de erro visível (`role="alert"`)
- **CA-9** Dado o botão "Salvar", quando se clica duas vezes seguidas (ou Enter duas vezes), então só uma requisição é enviada e só um cartão é criado (acréscimo)
- **CA-10** Dado o diálogo aberto, quando se percorre com Tab e Shift+Tab, então o foco nunca sai dele e o quadro atrás fica inerte (acréscimo)
- **CA-11** Dado um cartão com título de 200 caracteres sem espaços, quando o quadro aparece em 375 px, então o título quebra dentro da raia sem estourar a largura nem ser cortado (acréscimo)
- **CA-12** Dado o diálogo e o cartão no desktop e no celular, quando o desenvolvedor abre o localhost, então diálogo, fundo escurecido, campos e botões seguem o design system atual (visual)
- **CA-13** Dado o domínio `kanban`, quando se procura nos seus arquivos `.tsx`, então nenhuma classe definida só no CSS de outro domínio (`todo-error` e qualquer outra `todo-*`) é usada, e o erro de formulário e do quadro do Kanban tem estilo próprio no `kanban.css` (só tokens, sem hex solto), medido no navegador em `/kanban` aberto direto (sem passar por `/tarefas`): cor, borda e fundo do erro iguais aos de `.todo-error` da agenda

- **CA-14** Dado o quadro em `/kanban`, quando a tela carrega, então à direita do título "Kanban", na mesma linha, há uma barra com "+ Nova raia" e "+ Novo cartão" (nessa ordem, da esquerda para a direita, no mesmo estilo fantasma de hoje); o "Novo cartão" do pé de cada raia e a coluna "+ Nova raia" do fim do quadro não existem mais
- **CA-15** Dado "+ Novo cartão" na barra, quando se clica, então abre a tela de criar cartão com um campo "Raia" (select com as raias na ordem do quadro, já na primeira), e "Salvar" cria o cartão no fim da raia escolhida; sem raias, o botão fica desabilitado com "Crie uma raia primeiro" à vista; ao fechar, o foco volta ao botão
- **CA-16** Dado "+ Nova raia" na barra, quando se clica, então abre o mesmo campo de hoje (nome, "Criar", "Cancelar", Enter/Esc) ancorado logo abaixo da barra, e o foco volta ao botão ao fechar; no limite de 10 raias o botão fica desabilitado com "Limite de 10 raias" à vista
- **CA-17** Dada a janela de 375 px, quando se mede a barra, então ela fica abaixo do título, com os dois botões lado a lado e alvos de pelo menos 44 px (visual)

## Decisões do desenvolvedor

- Card: "Novo cartão" por raia abre a tela do cartão em branco; título 1 a 200, descrição opcional até 50.000, as mesmas regras de texto das tarefas; "Salvar" cria no fim daquela raia; Cancelar, Esc e clique fora fecham sem criar, e perguntam antes de descartar se algo foi digitado; foco começa no título e, ao fechar, volta ao botão.
- Card: clicar num cartão abre a mesma tela preenchida para ler e editar; dali também dá para excluir o cartão, com confirmação.
- Card: ações otimistas; se o servidor recusar, o estado volta e aparece mensagem visível.

- P6, aprovada como sugerida: excluir cartão é botão "Excluir" no rodapé do diálogo (à esquerda, destrutivo), com confirmação inline dentro do diálogo (mesmo padrão `alertdialog` da lixeira da agenda); sem desfazer, como o card pede.
- P3, aprovada como sugerida: "Novo cartão" fica no pé da raia, abaixo dos cartões, sempre visível.
- P8, aprovada como sugerida: o cartão mostra só o título inteiro e um ícone discreto de texto quando há descrição.

- P11, aprovada: toda cor nova do diálogo e do cartão usa tokens (`var(--color-*)`), sem hex solto (limite do `css.test.ts`).

- Correção apontada pelo orquestrador (2026-12-12): o Kanban usava `todo-error`, definida só em `domains/todos/todos.css`, que `/kanban` pode não carregar (dependência de CSS entre domínios; o card manda o que os dois usarem sair do `todos.css` ou ter estilo próprio). Decisão: o Kanban ganha `.kanban-error` em `kanban.css` com os mesmos tokens e sem `todo-error`; a agenda não muda (nada sai do `todos.css`, para não mexer na ordem da cascata medida na spec 01).

- Ajuste pedido pelo desenvolvedor depois da entrega (2026-12-12), muda o visual aprovado nas specs 05 e 06: os botões vão para uma barra no topo à direita do título (CA-14 a CA-17); sai o "Novo cartão" do pé da raia e a coluna "+ Nova raia" do fim; o "Novo cartão" ganha o campo "Raia" (select, primeira raia por padrão, cartão entra no fim da escolhida); sem raias, desabilitado com "Crie uma raia primeiro"; a 375 px a barra desce para baixo do título, dois botões lado a lado, alvo de 44 px; atualizar DESIGN.md ("Quadro Kanban"), testes de componente e e2e; a jornada cria um cartão escolhendo uma raia que não é a primeira. Substitui as decisões antigas de posição do "Novo cartão" (P3) e da "Nova raia" (P4) das specs 05 e 06. O desenvolvedor quer ver a barra antes de rodar a suíte inteira.

## Decisões tomadas sem consulta

- A classe nova chama-se `.kanban-alert`, não `.kanban-error` como o card dizia: `.kanban-error` já existe no `kanban.css` (layout do erro de carga do quadro). Mesmos tokens do `.todo-error`.
- Diálogo com o `<dialog>` nativo e `showModal()` (foco preso, fundo inerte, Esc) em vez de uma biblioteca nova: o projeto não tem Radix nos controles novos (TESTE-14). Clique fora = clique no próprio `<dialog>` (o fundo). Se o jsdom não tiver `showModal`/`close`, um polyfill mínimo entra no `vitest.setup.ts` e é registrado aqui.
- Erro de salvar: o diálogo fecha na hora (otimista, como a agenda); a falha reverte e mostra o `role="alert"` acima do quadro, citando o cartão pelo título. O texto digitado não volta ao diálogo.
- A descrição é sempre um `textarea` (ler e editar na mesma tela); texto puro, sem links.
- O componente `components/ui/dialog.tsx` não é do domínio porque a próxima tela com diálogo (outro domínio) o reaproveita; o domínio só o usa.
- O "Descartar alterações?" reaproveita o texto e os botões da agenda, mas é componente do Kanban (domínio não importa de domínio).
- O jsdom não tem `showModal`/`close`: polyfill mínimo em `apps/web/vitest.setup.ts` (abre e fecha pelo atributo `open`). Como o jsdom não prende foco nem torna o fundo inerte, o CA-10 é e2e (`acessibilidade.spec.ts`), não de componente como a tarefa 1.2 previa.
- No navegador o Tab pode sair do `<dialog>` para a interface do navegador (o `activeElement` vira o `body`) mas nunca para o quadro; o CA-10 mede isso, mais o ponto do botão do quadro não ser mais do quadro.
- O estado do diálogo vive no quadro (`use-card-flow.ts`), não na raia, e o foco volta por `data-new-card`/`data-card-id`: a raia otimista (id negativo) é recriada ao confirmar e levaria o diálogo e o elemento de origem junto. Por isso "Novo cartão" fica desabilitado numa raia otimista (ainda não existe no servidor) e o cartão otimista (id temporário) ainda não abre.
- Excluir devolve o foco ao "Novo cartão" da raia do cartão (o cartão some). A mensagem de erro cita o cartão pelo título e, nos 4xx, repete o texto do servidor.
- Editar sem mudar nada fecha sem enviar `PATCH`; só os campos alterados vão no `PATCH` (descrição apagada vai como `""`).
- Sem biblioteca de ícones no web: o ícone de descrição é um SVG inline. O CSS do diálogo (`.ui-dialog`) fica no `globals.css` por ser compartilhado; o do cartão, em `kanban.css`.
- As atualizações otimistas esperam o `cancelQueries` (uma micro-tarefa): o cartão aparece na hora para a pessoa, mas o teste usa `waitFor`.
- Ajuste da barra: "Novo cartão" só leva a raias já confirmadas pelo servidor (a raia otimista, de id negativo, não é opção do campo "Raia"; se só houver raias temporárias o botão fica desabilitado, sem texto, por um instante), como o "Mover para" já fazia. O título "Kanban" passou de `app/kanban/page.tsx` para o domínio (`KanbanHeader`), para a barra ficar na mesma linha dele; o `.app-page-title` e o foco no título depois de apagar a raia seguem iguais. No `acessibilidade.spec.ts` (CA-10) o ponto medido ganhou `.kanban-toolbar` ao lado de `.kanban-board`, porque o botão saiu da faixa do quadro: a mesma intenção.
