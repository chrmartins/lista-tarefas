# Edição no painel de detalhes

Card: TESTE-7
Base: c7bd991f07fe85f236bf8d58c0407617dd9244ca
Aprovação visual: sim

## Contexto

Com o painel de leitura (spec 02) e o PATCH de edição (spec 01), falta editar na própria linha: título, data, importância e descrição, com Salvar e Cancelar, erro sem perder o texto e aviso antes de descartar alterações.

## O que muda

- Rodapé do painel ganha o botão **Editar**. Editar transforma o painel em edição: Título, Data planejada, Importância e Descrição (área de texto na mesma fonte de 12 px, `maxLength` 50.000, contador "N/50.000" a partir de 49.000), com Salvar e Cancelar. Ao entrar na edição o foco vai para o campo de título.
- Salvar envia `PATCH` com os campos alterados (título aparado, data, importância, descrição); descrição esvaziada remove a descrição. Em sucesso volta à leitura com o painel aberto, o foco no painel, e a linha (título, nome acessível "(com descrição)", rodapé) já atualizada.
- Cancelar e a tecla Esc voltam à leitura, descartando; o foco volta ao painel.
- Validação no cliente com o esquema do contrato (título 1 a 200, data de calendário): mensagem no painel, sem PATCH, sem perder o texto.
- Erro do PATCH (rede, 4xx, 5xx): mensagem no próprio painel (`role="alert"`), o painel continua em edição com tudo o que foi digitado; enquanto envia, Salvar e Cancelar ficam desabilitados e cliques repetidos fazem um único PATCH.
- Alterações não salvas: ao fechar o painel (botão Detalhes ou título) ou abrir outra tarefa com edição suja, aparece, dentro do painel, o aviso `role="alertdialog"` "Descartar alterações?" com **Descartar** e **Continuar editando** (foco inicial em Continuar editando). Sem alteração, fecha ou troca sem perguntar.
- Data alterada ao salvar: a tela segue a tarefa, abrindo o Dia na nova data com o painel aberto em leitura; o dia antigo, em cache, deixa de mostrar a tarefa e a faixa de dias atualiza as contagens.
- `use-todos.ts`: `patchTodo` e `updateTodo` aceitam `UpdateTodoInput` completo e conferem a resposta contra todos os campos enviados; o cache de cada dia/semana passa a remover a tarefa que saiu do intervalo e incluir a que entrou.

## Fora do escopo

- Campo de descrição na criação, edição na visão Semana ou Mês (Detalhes da Semana abre o Dia, spec 02), desfazer, edição simultânea em duas abas, Markdown, persistência.

## Critérios de aceite

- **CA-1** Dado o painel em leitura, quando a pessoa aciona Editar, então o painel mostra os campos Título, Data planejada, Importância e Descrição preenchidos com os valores atuais, com Salvar e Cancelar, e o foco está no título
- **CA-2** Dada a edição com alterações, quando a pessoa aciona Salvar, então o PATCH leva os campos alterados, o painel volta à leitura com o texto novo, a linha mostra o novo título e o nome acessível "Detalhes de <título> (com descrição)", e o foco fica no painel; descrição esvaziada remove o sufixo e mostra "Sem descrição."
- **CA-3** Dada a edição, quando a pessoa aciona Cancelar ou pressiona Esc (inclusive dentro da área de texto), então o painel volta à leitura com os valores originais, sem PATCH, e o foco vai para o painel
- **CA-4** Dada a descrição em edição, quando o texto passa de 48.999 caracteres, então aparece o contador "N/50.000" (`aria-live` educado); em 50.000 ele indica o limite e colar texto maior mantém só os 50.000 primeiros caracteres
- **CA-5** Dada a edição com título vazio (ou só espaços), ou data inválida ou apagada, quando a pessoa aciona Salvar, então aparece a mensagem do campo no painel, nenhum PATCH é enviado e os textos digitados continuam
- **CA-6** Dado um erro no PATCH (rede caiu, 400 com mensagem, 500), quando a pessoa salva, então a mensagem aparece no painel (`role="alert"`), o painel continua em edição com tudo o que foi digitado, Salvar volta a estar habilitado para tentar de novo, e a linha e o rodapé seguem com os dados antigos
- **CA-7** Dado um PATCH em andamento, quando a pessoa clica Salvar de novo ou aciona Cancelar, então só um PATCH é enviado e os botões ficam desabilitados até a resposta
- **CA-8** Dado o painel com edição suja, quando a pessoa fecha o painel (botão Detalhes ou título) ou abre o de outra tarefa, então aparece dentro do painel o aviso `alertdialog` "Descartar alterações?" com Descartar e Continuar editando e o foco em Continuar editando; Continuar editando mantém tudo; Descartar fecha ou abre a outra tarefa sem salvar; sem alteração nenhuma pergunta aparece
- **CA-9** Dado o Salvar com a data alterada, quando o PATCH confirma, então o Dia abre na nova data com o painel da tarefa aberto em leitura e o foco nele; voltar ao dia antigo não mostra a tarefa; a faixa de dias reflete as contagens novas
- **CA-10** Dado o painel aberto, quando a pessoa percorre o fluxo (abrir, Editar, descrição com link, Salvar, recarregar a página), então o link aparece clicável e a descrição persiste (e2e, na jornada)
- **CA-11** Dada a edição aberta, quando o painel é exibido no desktop e no celular, então a área de texto usa a mesma fonte de 12 px da leitura, o contador, a mensagem de erro e o aviso de descartar seguem o mesmo fundo `#262B3C` e a paleta atual, e os botões Salvar e Cancelar ficam visíveis sem estourar em 375 px (visual)

## Decisões do desenvolvedor

- Ver 01 (as quatro decisões, inclusive o aviso inline `alertdialog` e a tela que segue a tarefa quando a data muda).
- Aprovação visual: sim.
- Ajustes depois da parada visual: Salvar preenchido em caramelo (`#B99B7D`, texto `#212433`, contraste 5,90:1; reusa a classe `add-button` da criação), Cancelar segue com borda; descrição cresce com o texto até cerca de 70dvh e só então rola (`field-sizing: content`); Importância da edição igual ao seletor da criação (seta nativa, texto à esquerda).
- Fora do escopo da 03, pedido pelo desenvolvedor: no celular a faixa de dias rola até o dia aberto ao carregar e ao mudar de dia (`scrollIntoView` com `inline: 'center'`; sem animação com movimento reduzido). Provado por teste de componente ("faixa rolável: …", agenda-faixa.test.tsx) e e2e ("faixa de dias no celular: …", acessibilidade.spec.ts); não pertence a nenhum CA.

## Decisões tomadas sem consulta

- O PATCH envia só os campos que mudaram, para não regravar o que não foi tocado e permitir a regra "sem alterações" do aviso de descartar (comparação com os valores originais, após trim).
- O contador aparece com mais de 48.999 caracteres, isto é, a partir de 49.000; o limite é imposto por `maxLength`, e o colado maior é truncado pelo navegador.
- O aviso de descartar fica dentro do painel que está sendo fechado ou trocado; descartar para abrir outra tarefa abre a pedida.
- Concluir a tarefa ou trocar o selo com a edição aberta não altera os campos em edição (a importância do formulário continua a do início); se salvar sem tocar na importância, ela não é enviada.
- Mensagem de erro do PATCH: o `message` de 4xx quando existir, senão a genérica `Não foi possível atualizar a tarefa. Tente novamente.` (a existente), mostrada no painel em vez do alerta global da lista.
- Salvar sem nenhuma alteração volta à leitura sem PATCH; Esc com o aviso de descartar aberto equivale a Continuar editando; Enter no título salva (formulário).
- Título sem `maxLength` no campo: acima de 200 caracteres a validação mostra a mensagem do esquema (a mesma da criação); data inválida usa "Informe uma data válida.".
- Cache: só um PATCH com `plannedDate` move a tarefa entre dias/semanas (as sessões guardam `moved` para o merge do GET descartar o dia antigo); conclusão e importância seguem o caminho de antes.
- `updateTodo` ganhou `onError` opcional: com ele, a mensagem vai ao painel; sem ele, ao alerta global (comportamento anterior). O 4xx com `message` agora também aparece no alerta global dos PATCHs de conclusão e selo.
- O rodapé de leitura virou `div.todo-details-footer` (com a `dl` dentro e o botão Editar à direita).
- Fundo `#161616` do cartão (mudança manual do desenvolvedor, ver 02): telas 02 e 03 geradas com ele; contrastes sobre o cartão e dentro do painel conferidos, sem reprovação.
