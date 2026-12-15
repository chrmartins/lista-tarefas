# Mural: criar, editar, mudar a cor e excluir com Desfazer

Card: TESTE-18
Base: 752ce32a81af80a6fc51197913222301ad7a707e
Aprovação visual: não

## Contexto

Com os recados na tela (spec 02), esta entrega deixa a pessoa escrever no mural: "+ Novo recado", edição no próprio papel com a barra de cores, o menu ⋯ com "Mudar cor" e "Excluir", e a exclusão sem confirmação com "Recado excluído." e Desfazer, como no protótipo aprovado (`int-editar.png`, `int-menu.png`, `int-novo.png`). Tudo otimista, com reversão e aviso se o servidor recusar.

## O que muda

- Cabeçalho: botão fantasma "+ Novo recado" à direita do título, na mesma linha (como o "+ Novo cartão" do Kanban).
- Recado: o texto vira um botão (o nome dele é o texto; o `article` continua nomeado pelo texto) que abre a edição; na faixa de cola, o botão ⋯ "Ações do recado" (`MenuButton floating`), sempre à vista.
- Edição no papel: `textarea` "Texto do recado" (placeholder "Escreva o recado…", 280 caracteres, também ao colar), o recado sobe por cima dos outros e perde a rotação enquanto edita; logo abaixo, a barra `role="toolbar"` "Edição do recado" (faixa `--color-lane-header`, texto `--color-lane-header-ink`) com as cinco cores (grupo "Cor do recado", botões "Cor Amarelo"… com `aria-pressed` e ✓), "Excluir" e "Pronto".
- Fechar a edição: Esc, Ctrl/⌘+Enter, "Pronto" ou clicar fora salvam (texto aparado); o foco volta ao texto do recado, menos no clique fora.
- "+ Novo recado": rascunho vazio, amarelo, 14x14rem, no primeiro espaço livre do mural (da esquerda para a direita, de cima para baixo; sem espaço, abaixo do recado mais baixo), já em edição, e a tela rola até ele. Fechar faz o `POST`, com ou sem texto (ajuste do dono).
- Menu ⋯ (desktop e celular, por enquanto): "Mudar cor" (as cinco cores, `aria-pressed` e ✓) e "Excluir". "Mover para frente" e "Tamanho" entram na 04; os itens de ordem do celular, na 05.
- Excluir (barra ou menu): o recado some na hora, `DELETE`, e o aviso fixo no pé da tela (`role="status"`, faixa `--color-lane-header`) diz "Recado excluído." com o botão "Desfazer"; o foco vai para "+ Novo recado". Desfazer chama `restore` e o recado volta igual.
- Fila de escritas: `domains/kanban/dados/write-queue.ts` sobe para `lib/write-queue.ts` sem mudar (o Kanban passa a importar de `@/lib/write-queue`); o mural usa uma fila própria, para os pedidos de um recado nunca chegarem fora de ordem.
- `DESIGN.md`: regras da edição, do ⋯ e do Desfazer no lugar da confirmação (com o porquê).

## Fora do escopo

- "Mover para frente", "Tamanho", arrastar e redimensionar (spec 04); grade e ordem no celular (spec 05).
- Mover recado pelas setas, transformar em tarefa ou cartão (fora do card).

## Critérios de aceite

- **CA-1** Dado o mural carregado, quando a pessoa clica em "+ Novo recado", então um recado vazio aparece no primeiro espaço livre, já com o campo "Texto do recado" focado e a barra de edição, e a tela rola até ele; clicar de novo com um rascunho aberto fecha esse (salvando ou descartando) e abre um só rascunho novo
- **CA-2** Dado um recado, quando a pessoa clica no texto dele, então o texto vira o campo "Texto do recado" com o cursor no fim (até 280 caracteres, também ao colar) e a barra "Edição do recado" mostra as cinco cores (a atual com `aria-pressed="true"` e ✓), "Excluir" e "Pronto"
- **CA-3** Dado um recado em edição com o texto mudado, quando a pessoa aperta Esc, Ctrl/⌘+Enter, "Pronto" ou clica fora, então a edição fecha, o recado mostra o novo texto aparado e um `PATCH` leva só o `text`; sem mudança nenhum pedido sai; nos três primeiros caminhos o foco volta ao texto do recado
- **CA-4** Dado um recado em edição ou com o ⋯ aberto, quando a pessoa escolhe outra cor (na barra ou em "Mudar cor"), então o papel muda na hora, o `aria-pressed` e o ✓ passam para a cor escolhida e um `PATCH` leva só a `color`
- **CA-5** Dado um rascunho de "+ Novo recado", quando a pessoa fecha a edição, com ou sem texto, então um `POST` leva texto (vazio se nada foi escrito), cor, `x`, `y` e 14x14, o recado passa a ter o id do servidor e continua no mural (ajuste do dono: antes o rascunho vazio era descartado)
- **CA-6** Dado um recado salvo, quando a pessoa apaga todo o texto e fecha a edição, então um `PATCH` grava o texto vazio e o recado continua no mural, sem aviso de exclusão (ajuste do dono: antes virava exclusão com Desfazer)
- **CA-7** Dado um recado, quando a pessoa abre o ⋯ "Ações do recado" pelo teclado (Tab até ele, Enter), então o painel abre com "Mudar cor" e "Excluir", o Tab percorre os itens na ordem e Esc fecha o painel com o foco de volta no ⋯
- **CA-8** Dado um recado, quando a pessoa escolhe "Excluir" (na barra ou no ⋯), então ele some na hora sem confirmação, um `DELETE` sai, o aviso `role="status"` diz "Recado excluído." com "Desfazer" e o foco vai para "+ Novo recado"; o aviso some em 8 s, hover ou foco nele pausam o relógio, ele some de qualquer jeito 50 s depois da exclusão, e uma nova exclusão substitui o aviso
- **CA-9** Dado o aviso de exclusão, quando a pessoa clica em "Desfazer", então o recado volta com a mesma posição, tamanho, cor e camada, o aviso some e o foco vai para o ⋯ do recado; se o `restore` falhar, um `role="alert"` no aviso explica (rede ou 5xx mantêm o "Desfazer"; 4xx encerra o aviso)
- **CA-10** Dado o servidor recusando ou fora (400, 404, 500, rede) ao criar, salvar o texto, mudar a cor ou excluir, quando a resposta chega, então o mural volta ao que era antes da ação e um `role="alert"` acima do painel diz o que falhou citando o recado; no 404 o recado sai da tela e a lista é buscada de novo
- **CA-11** Dado duas mudanças seguidas no mesmo recado (texto e depois cor) com a primeira resposta atrasada, quando as duas respostas chegam fora de ordem, então os pedidos saem na ordem das ações e a tela fica com o último estado (acréscimo)
- **CA-12** Dado a barra de edição, o menu ⋯ e o aviso, quando a pessoa os vê nos dois temas, então seguem `prototipo/int-editar.png`, `int-menu.png` e o aviso do protótipo no pé da tela, com o recado em edição sem rotação e com a sombra maior (visual)

## Decisões do desenvolvedor

- Ver 01 (excluir sem confirmação, Desfazer por 8 s).
- Ajuste do dono (2026-12-15): "pode criar vazio" — rascunho fechado vazio é salvo e recado esvaziado continua salvo vazio; substitui a resposta da pergunta 3 (ver 01).

## Decisões tomadas sem consulta

- ~~Recado salvo que fica vazio vira exclusão com Desfazer (o texto anterior volta), em vez do descarte sem volta do protótipo — aprovado pelo dono (pergunta 3). O rascunho novo vazio continua só descartado (nunca foi ao servidor).~~ (substituída pelo ajuste do dono "pode criar vazio")
- O aviso de exclusão segue as regras do aviso das tarefas (`domains/todos/aviso/use-notice.ts`): 8 s com pausa por hover e foco, teto de 50 s (o servidor só restaura por 60 s), uma exclusão por vez. O mural tem o próprio hook; subir o das tarefas para `lib/` mexeria no domínio das tarefas, fora do card (fica em "Dívidas encontradas").
- O aviso fica fixo no pé da tela, centralizado, como no protótipo (não acima da lista, como nas tarefas): o mural pode ser mais alto que a janela.
- Foco: depois de excluir, "+ Novo recado" (o recado sumiu); depois de desfazer, o ⋯ do recado; depois de fechar a edição, o texto do recado.
- Recado ainda sem id do servidor (rascunho em envio): sem ⋯, como a raia otimista do Kanban; o `POST` em andamento não se repete.
- Abrir a edição sobe o recado só na tela enquanto edita; a camada salva só muda quando ele é movido ou redimensionado (spec 04): mudar texto ou cor não é "mexer".
- Primeiro espaço livre: busca de 1rem em 1rem a partir de (1,5; 1,5), com 1rem de folga entre papéis, na largura atual do mural; sem espaço, 1,5rem abaixo do recado mais baixo.
- A barra de edição fica centralizada sob o recado e é contida na largura do mural (encosta na borda quando o recado está no canto).
- Enter no campo quebra a linha; só Ctrl/⌘+Enter salva (como no cartão do Kanban).
- A fila de escritas do Kanban sobe para `lib/` sem mudar o código (só o caminho do import e do teste), porque agora serve a dois domínios (regra do `AGENTS.md`).
- O rascunho de "+ Novo recado" vive no cache com id negativo (como a raia otimista do Kanban) e mantém a mesma chave na tela depois de receber o id do servidor, para o foco não se perder.
- `MenuButton` ganhou `onOpenChange` opcional: o recado precisa saber que o menu abriu para subir por cima dos outros (o painel fica dentro do papel, sem `floating`, porque o papel inclinado seria a referência de um painel `fixed`).
- O papel deixou de ter `overflow: clip` (a barra e o menu saem dele); quem corta o texto na borda é o próprio botão do texto, e o teste de layout da 02 continua passando sem mudar.
- O CSS do mural foi dividido em `mural.css` e `mural-edicao.css` (barra, menu, cores e aviso), os dois importados pelo `index.ts`, porque cada arquivo do domínio tem até 250 linhas (CA-9 da 02).
- "Excluir" na barra de um rascunho só o descarta (anuncia "Recado descartado."), sem aviso de Desfazer: ele nunca foi ao servidor.
- Desfazer em andamento fica `aria-disabled` (não `disabled`), para o foco não cair no `body`; recusado com 4xx, o aviso mostra o motivo sem o botão e some no relógio normal.
- Hover de "Excluir" na faixa escura usa só o fundo `--color-lane-header-hover`, sem o vermelho do protótipo: o `--color-danger` do tema claro é escuro e sumiria na faixa.
- O botão ⋯ do recado tem 2,2 x 1,9rem (a altura da faixa de cola), um pouco maior que os 1,6rem do protótipo, para o alvo passar de 24 px.
- Ajuste "pode criar vazio": os testes antigos do descarte (CA-1 "rascunho vazio aberto descarta", CA-5 "rascunho vazio descartado", CA-6 "esvaziado é excluído") foram reescritos para o comportamento novo, não apagados; o CA-1 do segundo clique agora espera o primeiro rascunho salvo vazio (um `POST`).
- Recado vazio: o papel fica sem texto à vista e o botão do texto (e o `article`) se chama "Recado vazio" por um `sr-only`; nos alertas de falha ele aparece como "recado vazio" no lugar do texto entre aspas.
- Mensagem do 400 de texto passou a "text é obrigatório e deve ter até 280 caracteres" (a antiga dizia "de 1 a 280").
