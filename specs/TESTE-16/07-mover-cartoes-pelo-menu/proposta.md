# Mover cartões pelo menu (Mover para…, Subir, Descer)

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904
Aprovação visual: não

## Contexto

Arrastar é o jeito principal de mover cartões (09), mas teclado e leitor de tela precisam de outro caminho. Esta spec dá a cada cartão um menu com "Mover para…" uma raia, "Subir" e "Descer", e cria a fila de escritas em ordem que impede que dois movimentos rápidos terminem fora da ordem do último. O arrasto (09) e a edição de raias (08) reaproveitam essa fila.

## O que muda

- Menu do cartão (`MenuButton`, botão "Ações do cartão" com ⋯, sempre à vista, ao lado do botão que abre o cartão, nunca dentro dele), com: `Mover para <raia>` (um item por outra raia; o cartão entra no fim), `Subir` e `Descer` (um passo; desabilitados no primeiro e no último).
- `dados/`: `moveCard` otimista (reordena o cache na hora, envia `POST /cards/:id/move`) e uma fila de escritas em ordem (`write-queue.ts`): cada escrita só sai depois da anterior terminar, a resposta de uma escrita velha não sobrescreve o estado de uma mais nova, e a falha de uma reverte só o que ela mudou.
- Depois de mover, o foco fica no botão ⋯ do cartão movido e uma região `role="status"` (só para leitor de tela) diz "Cartão movido para Feito" ou "Cartão movido para cima".
- Jornada e2e ganha o passo de mover só pelo teclado.

## Fora do escopo

- Arrastar (09); mover raia (08); mover vários cartões de uma vez; desfazer.

## Critérios de aceite

- **CA-1** Dado um cartão com outras raias no quadro, quando se abre o menu do cartão e se escolhe "Mover para Feito", então o cartão sai da raia de origem e entra no fim de "Feito" na hora, as contagens mudam e, ao recarregar, a ordem é a mesma
- **CA-2** Dado um cartão no meio de uma raia, quando se escolhe "Subir" ou "Descer", então ele troca de lugar com o vizinho na hora e, ao recarregar, a ordem é a mesma; "Subir" está desabilitado no primeiro cartão e "Descer" no último
- **CA-3** Dado o menu do cartão, quando se abre, então ele não lista a raia atual em "Mover para" e, se o quadro tem uma raia só, não oferece "Mover para" (acréscimo)
- **CA-4** Dado um cartão movido pelo menu, quando o movimento termina, então o foco está no botão do menu do cartão movido e um aviso `role="status"` diz para onde ele foi
- **CA-5** Dado que a API recusa o movimento (400, 404 ou falha de rede), quando se move, então o cartão volta ao lugar de antes e aparece uma mensagem de erro visível (`role="alert"`); em qualquer falha o quadro é buscado de novo do servidor quando a fila esvazia (acréscimo no recarregar; substituiu "só o 404")
- **CA-6** Dados dois movimentos rápidos do mesmo cartão (por exemplo "Descer" e "Descer" ou "Mover para Feito" e depois "Subir"), quando as respostas chegam em qualquer ordem, então os pedidos saem na ordem em que foram feitos, um depois do outro, e a tela termina na posição do último
- **CA-7** Dados dois movimentos em que o primeiro falha e o segundo é de outro cartão, quando as respostas chegam, então só o primeiro é revertido e o segundo permanece (acréscimo)
- **CA-8** Dado o menu do cartão, quando se usa só o teclado (Tab até o menu, Enter, setas ou Tab nos itens, Enter, Esc), então todos os movimentos são possíveis, Esc fecha o menu e devolve o foco ao botão ⋯ (jornada e2e)

- **CA-9** Dado um cartão com dois movimentos seguidos na fila em que o 1º falha (500) e o 2º passa, quando as respostas chegam, então a tela termina igual ao servidor: a falha do 1º não reverte para o "antes" quando há movimento posterior do mesmo cartão na fila, e em qualquer falha o quadro é buscado de novo quando a fila esvazia
- **CA-10** Dado o menu do último cartão da última raia (e o menu da raia), quando se abre a 1280 e a 375 px, então o último item fica inteiro dentro da janela e não é cortado pela rolagem do quadro
- **CA-11** Dado o menu do cartão (e o menu da raia, da spec 08) com itens desabilitados nas pontas ("Subir" no primeiro, "Descer" no último; "Mover para a esquerda/direita" nas pontas; "Apagar raia" na última), quando o menu abre, então o item desabilitado tem cor diferente do ativo (texto `var(--color-muted)`), `cursor: not-allowed` e contraste de pelo menos 3:1 sobre o painel

## Decisões do desenvolvedor

- Card: sem arrastar, para teclado e leitor de tela, o menu do cartão tem "Mover para…" a raia (o cartão entra no fim), "Subir" e "Descer"; depois de mover, a ordem continua igual ao recarregar; dois movimentos seguidos e rápidos terminam na ordem do último; na tela as ações são otimistas e, se o servidor recusar, o estado volta e aparece mensagem visível.

- P2, aprovada como sugerida: o botão ⋯ do cartão fica sempre à vista (também no toque), à direita do título, fora do botão que abre o cartão (dois botões irmãos, nunca um dentro do outro); "Mover para…" lista as outras raias como itens no mesmo painel do menu, sem submenu; "Subir" e "Descer" ficam desabilitados nas pontas (e não escondidos).
- P10, aprovada como sugerida: o aviso de movimento é só para leitor de tela (região visualmente escondida com `role="status"`), sem toast visível; o foco permanece no ⋯ do cartão movido.

- Ajustes pedidos pelo desenvolvedor depois da entrega (2026-12-12): (2) defeito em `use-card-move.ts`: primeiro o teste que reproduz (1º movimento falha com 500, 2º passa, a tela tem de terminar igual ao servidor) visto falhar; correção: não reverter para o "antes" quando houver movimento posterior do mesmo cartão na fila, e em qualquer falha marcar `needsRefetch` para buscar o quadro quando a fila esvaziar (CA-9); (3) o painel do menu do cartão e da raia é cortado pelo `overflow-x` do `.kanban-board` ("Subir" sai pela metade no último cartão da última raia a 1280 e a 375 px): o painel sai da caixa do quadro (camada de topo, por exemplo popover ou `position: fixed` ancorado no botão), sem mudar o menu da lista de tarefas além do necessário; e2e a 1280 e a 375 px abrindo o menu do último cartão da última raia e conferindo o último item inteiro dentro da janela, visto falhar antes (CA-10).
- (2026-12-12) Em qualquer falha de movimento o quadro é buscado de novo quando a fila esvazia; isso substitui "só o 404 recarrega" (CA-5 do menu, CA-8 do arrasto da spec 09, cujas expectativas foram atualizadas só nisso).

- (2026-12-13) Itens desabilitados dos menus do cartão e da raia usam o mesmo estado desabilitado do resto da UI (texto `var(--color-muted)`, `cursor: not-allowed`), com contraste mínimo de 3:1 sobre o painel; medido: "Descer" do último cartão tinha a mesma cor e `cursor: pointer` dos ativos, sem regra `:disabled` para `.kanban-menu-item`. Pedido ao dono do CSS de `kanban.css`; vale também para o menu da raia (spec 08). Sem nova parada: lint, tipos, Vitest do web, e2e do quadro e `pr.md`.
- (2026-12-13) Correção de teste dependente da data, anterior ao card (já falhava no `51296c6` num domingo): `agenda-consulta.test.tsx`, CA-6 "escolher outro dia no campo…", passa a fixar o relógio numa quarta-feira (`vi.useFakeTimers({ toFake: ['Date'] })` + `vi.setSystemTime(new Date('2026-12-09T12:00:00'))`, `vi.useRealTimers()` no fim) para "amanhã" cair na mesma semana. Só o teste; a agenda não muda. Sem critério novo (não muda o produto). Também listar outros testes da agenda que calculam "hoje"/"amanhã" pela data real sem relógio fixo, sem mexer neles se passarem. O CI roda no domingo e o merge exige CI verde.
## Decisões tomadas sem consulta

- A fila de escritas serializa por quadro (uma fila só): o servidor também serializa (03/04), mas a fila garante a ordem de chegada e a regra "resposta velha não sobrescreve". A atualização do cache vem do estado otimista e só reconcilia com o servidor ao fim da fila (refetch), como a agenda faz com `session.moved`.
- O menu usa `components/menu-button.tsx` como está (ele abre o painel logo abaixo, e a ordem do HTML é a ordem do Tab); o painel abre à esquerda quando falta espaço à direita (`right: 0` já é o padrão do `.menu-panel`).
- Duas formas de abrir (clicar no cartão e o menu ⋯) não duplicam estado: abrir o menu não abre o diálogo e vice-versa; só um dos dois fica aberto de cada vez (o outro fecha) (acréscimo coberto pelo CA-8 da jornada).
- O "Mover para" não lista raia otimista (id negativo) e cartão ainda não confirmado (id negativo) não mostra o menu.
- O refetch ao fim da fila só acontece depois de um 404 (nos outros erros a reversão local já iguala o servidor); o aviso `role="status"` fica sempre no quadro e só é preenchido depois de o servidor confirmar.
- O ⋯ some o chevron do `MenuButton` por CSS (`.kanban-card-menu .menu-chevron`), para ficar só o ⋯.
- Ajuste CA-10: `MenuButton` ganhou a opção `floating` (painel `position: fixed` ancorado no botão); só os menus do Kanban a usam, o da agenda foi medido igual à base.
