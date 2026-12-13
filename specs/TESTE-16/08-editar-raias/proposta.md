# Editar raias: renomear, mover e apagar

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904
Aprovação visual: não

## Contexto

As raias já existem na tela e dá para criar (05). Esta spec dá a cada raia um menu com Renomear, "Mover para a esquerda", "Mover para a direita" e "Apagar raia", com as regras do card: nunca apagar junto com os cartões, e o quadro nunca fica sem raias. Reaproveita a fila de escritas da 07.

## O que muda

- Menu da raia (`MenuButton`, "Ações da raia", ⋯ no cabeçalho, sempre à vista): Renomear, Mover para a esquerda, Mover para a direita, Apagar raia.
- Renomear: o nome vira um campo no próprio cabeçalho, com "Salvar" e "Cancelar"; Enter salva, Esc cancela, foco no campo.
- Mover: troca de lugar com a vizinha, otimista e pela fila da 07; "esquerda" desabilitado na primeira, "direita" na última.
- Apagar: confirmação inline na raia (`alertdialog`, foco em "Cancelar", Esc cancela): sem cartões, "Apagar a raia X?"; com cartões, o texto diz quantos há e mostra um seletor "Mover todos para" com as outras raias (a primeira escolhida) e o botão "Mover e apagar". Não existe apagar junto com os cartões. Na única raia que sobrar, "Apagar raia" fica desabilitado com o motivo.
- Jornada e2e: renomeia, move e apaga as raias que ela criou (limpeza da 05).

## Fora do escopo

- Arrastar raias, desfazer exclusão de raia, cor ou ícone da raia.

## Critérios de aceite

- **CA-1** Dada uma raia, quando se escolhe "Renomear", digita-se um nome válido e se aciona "Salvar" (ou Enter), então o nome muda na hora, o campo fecha e, ao recarregar, o nome continua; Esc ou "Cancelar" fecham sem mudar nada
- **CA-2** Dado o campo de renomear, quando o nome está vazio ou só tem espaços, então aparece o erro e nada é enviado; o campo aceita até 50 caracteres e o nome vai aparado
- **CA-3** Dado o quadro com três raias, quando se escolhe "Mover para a direita" na primeira (ou "esquerda" na última), então as duas trocam de lugar na hora, o foco fica no menu da raia movida e, ao recarregar, a ordem é a mesma; "esquerda" está desabilitado na primeira e "direita" na última
- **CA-4** Dada uma raia sem cartões, quando se escolhe "Apagar raia", então aparece "Apagar a raia …?" com o foco em "Cancelar"; "Apagar" remove a raia e "Cancelar" ou Esc fecham sem apagar
- **CA-5** Dada uma raia com três cartões, quando se escolhe "Apagar raia", então a confirmação diz que há 3 cartões e oferece "Mover todos para" as outras raias; "Mover e apagar" leva os cartões para o fim da raia escolhida, na mesma ordem, e apaga a raia; não existe opção de apagar junto com os cartões
- **CA-6** Dado um quadro com uma única raia, quando se abre o menu dela, então "Apagar raia" está desabilitado e o motivo ("O quadro precisa ter ao menos uma raia") está à vista no menu
- **CA-7** Dado que a API recusa renomear, mover ou apagar (400, 409, 404 ou falha de rede), quando a ação é feita, então a raia (e os cartões) voltam ao estado de antes e aparece uma mensagem de erro visível (`role="alert"`); com 404 o quadro é recarregado
- **CA-8** Dados dois movimentos de raia em sequência rápida, quando as respostas chegam em qualquer ordem, então os pedidos saem na ordem e a tela termina na ordem do último
- **CA-9** Dada a confirmação de apagar, quando se aciona "Apagar" ou "Mover e apagar" duas vezes seguidas, então só uma requisição é enviada (acréscimo)
- **CA-10** Dada a confirmação de apagar aberta, quando se abre o menu de outra raia e se escolhe "Apagar raia" ali, então a primeira confirmação fecha e só uma fica aberta (acréscimo)
- **CA-11** Dado o quadro em 375 px, quando se abre o menu e a confirmação da raia, então o menu e a confirmação cabem na largura da tela e os alvos de toque têm pelo menos 32 px (acréscimo, e2e)

## Decisões do desenvolvedor

- Card: renomear com as mesmas regras do criar (1 a 50, sem espaços nas pontas); mudar a ordem com "Mover para a esquerda" e "Mover para a direita" no menu da raia; apagar sem cartões depois de uma confirmação; com cartões a confirmação diz quantos há e oferece mover todos para outra raia antes de apagar; não existe apagar junto com os cartões; o quadro nunca fica sem raias (a última não pode ser apagada).
- Card: ações otimistas; se o servidor recusar, o estado volta e aparece mensagem visível.

- P7, aprovada como sugerida: menu da raia ⋯ no cabeçalho, sempre à vista (também no toque), com os itens nessa ordem; os itens de mover ficam desabilitados nas pontas (e não escondidos), e "Apagar raia" desabilitado com o motivo visível na única raia.
- P5, aprovada como sugerida: renomear é inline no cabeçalho, com "Salvar" e "Cancelar" visíveis (alvo de toque), Enter salva e Esc cancela.
- P6, aprovada como sugerida: apagar raia tem confirmação inline dentro da raia (mesmo padrão `alertdialog` da lixeira da agenda), sem desfazer; a raia de destino padrão é a primeira das outras.
- P13, aprovada como sugerida: nomes repetidos de raia são aceitos (ver 03).

## Decisões tomadas sem consulta

- O seletor de destino é o `Select` de `components/ui/select.tsx`.
- Foco depois de apagar: vai para o título "Kanban" da página (a raia some e o foco não pode ficar no vazio); depois de renomear, volta ao ⋯ da raia.
- Quando a mesma raia recebe apagar e mover em seguida, a fila da 07 serializa.
- A raia otimista (id temporário) não tem menu, e "Mover para a direita" fica desabilitado quando a vizinha da direita ainda é temporária: o servidor não a conhece.
- O motivo de "Apagar raia" desabilitado também vale quando as outras raias são todas temporárias (nenhum destino real).
- Depois de mover ou apagar, só a fila de raias evita o problema conhecido da 07: ao falhar, o que a ação mexeu volta, e se havia outras escritas na fila (ou foi 404) o quadro é buscado de novo quando ela esvazia. O `use-card-move.ts` (07) continua com o problema, não mexido.
- O menu aberto dá folga ao fim do quadro (`:has` no `padding-bottom`) para o painel não criar rolagem vertical dentro do quadro.
- O foco depois de apagar vai ao `h2` da página (`.app-page-title`, ganhou `tabIndex={-1}` em `app/kanban/page.tsx`).
