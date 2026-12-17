# Criar, renomear e excluir projetos

Card: TESTE-19
Base: 620931f2d09d506592d8e8cc758ffab04b2f8fac
Aprovação visual: não

## Contexto

Com a lista, as rotas e o cabeçalho prontos (spec 02), a pessoa agora gerencia os projetos pela tela: cria na barra lateral, renomeia no título e exclui com confirmação, até chegar ao estado vazio.

## O que muda

- `projetos/novo-projeto.tsx`: "+ Novo projeto" vira um campo na própria lista ("Nome do projeto", até 50); Enter cria e navega para `/kanban/<id>` com o foco no título; Esc cancela e devolve o foco ao botão. O botão "Novo projeto" do estado vazio abre o mesmo campo com o foco nele.
- Cabeçalho: botão ⋯ "Ações do projeto" (`MenuButton`, sempre à vista, também no toque) ao lado do nome, com "Renomear" e "Excluir projeto", nessa ordem.
- `projetos/renomear-projeto.tsx`: o nome vira campo com "Salvar" e "Cancelar" (padrão de `raia/rename-lane.tsx`); a lista atualiza junto; o foco volta ao ⋯.
- `projetos/excluir-projeto.tsx`: confirmação inline abaixo do título (`alertdialog`, padrão de `raia/delete-lane-confirm.tsx`) com contagem de raias e cartões vinda da lista; exclusão otimista na lista; depois abre o projeto anterior (ou o seguinte, se era o primeiro) e o foco vai ao título; excluir o último leva ao estado vazio.
- `DESIGN.md`: regras de criar, renomear e excluir projeto (exclusão definitiva com contagem, nome único), cada uma com o porquê.

## Fora do escopo

Desfazer a exclusão; arquivar, reordenar, cor ou ícone; mover cartão entre projetos; avisar outra aba que o projeto foi excluído (a outra aba cai em "Projeto não encontrado" ao recarregar).

## Critérios de aceite

- **CA-1** Dado a lista, quando a pessoa clica em "+ Novo projeto", então vira o campo "Nome do projeto" com foco e limite de 50 caracteres; Esc fecha o campo sem criar e o foco volta ao botão.
- **CA-2** Dado o campo, quando o nome é vazio (ou só espaços), então mostra "Dê um nome ao projeto" e não envia; quando repete um nome existente (outra caixa, espaços nas pontas), mostra "Já existe um projeto com esse nome" (a recusa do servidor) e não cria.
- **CA-3** Dado um nome válido, quando a pessoa aperta Enter, então o projeto é criado com "A fazer", "Fazendo" e "Feito", a página navega para `/kanban/<id>`, o campo fecha, o foco vai ao título, a lista mostra o novo projeto selecionado e, no celular, a gaveta fecha.
- **CA-4** Dado um envio em andamento, quando a pessoa aperta Enter de novo, então só um projeto é criado; se o servidor falha (5xx ou rede), o campo continua com o texto e um aviso diz que não foi possível criar (acréscimo).
- **CA-5** Dado um projeto aberto, quando a pessoa abre "Ações do projeto", então o ⋯ está à vista sem hover (também no toque), o menu tem "Renomear" e "Excluir projeto", nessa ordem, e Esc fecha o menu devolvendo o foco ao ⋯.
- **CA-6** Dado "Renomear", quando o nome muda e a pessoa aperta Enter ou "Salvar", então o título e o item da lista mostram o nome novo (aparado), o campo fecha e o foco volta ao ⋯.
- **CA-7** Dado o campo de renomear, quando a pessoa aperta Esc ou "Cancelar", então nada muda e o foco volta ao ⋯; nome vazio ou repetido mostra o erro (mesmos textos do CA-2) e não envia.
- **CA-8** Dado "Excluir projeto", quando abre a confirmação, então ela é um `alertdialog` abaixo do título com "Excluir o projeto “X”?" e "Somem junto N raias e M cartões. Isso não pode ser desfeito.", o foco está em "Cancelar", e Esc ou "Cancelar" a fecha sem excluir.
- **CA-9** Dado a confirmação, quando a pessoa escolhe "Excluir projeto", então o projeto sai da lista na hora, a página abre o projeto anterior (o seguinte, se era o primeiro), o foco vai ao título, e o servidor apaga projeto, raias e cartões.
- **CA-10** Dado só um projeto, quando é excluído, então a tela mostra o estado vazio e a barra do quadro não aparece.
- **CA-11** Dado que o servidor recusa a exclusão, quando a pessoa confirma, então o projeto volta à lista no mesmo lugar, a página fica nele e um aviso `role="alert"` mostra o motivo.
- **CA-12** Dado o estado vazio, quando a pessoa aperta "Novo projeto", então o campo da barra lateral abre com o foco nele (no celular, a gaveta abre antes).

## Direção visual

Segue `specs/TESTE-19/prototipo/projetos.html`: campo na lista com a mensagem de erro embaixo em vermelho pequeno, título com campo e "Salvar"/"Cancelar" iguais aos da raia, confirmação com fundo e borda de perigo e botão destrutivo. Tokens e componentes do app (`Input`, `Button`, `Alert`, `MenuButton`); nenhuma cor nova. O que o protótipo não mostra: erro ao criar por falha de servidor e aviso de falha na exclusão usam o `Alert` já usado nas raias; no celular o campo ocupa a largura da lista dentro da gaveta e a confirmação ocupa a largura toda abaixo do título.

## Decisões do desenvolvedor
- Spec aprovada com as 7 respostas sugeridas (ver 01).

- "+ Novo projeto" vira campo na lista; Enter cria, Esc cancela (card).
- Renomear no título como a raia; ⋯ "Ações do projeto" sempre à vista (card).
- Excluir com confirmação inline, definitiva, com contagem, sem Desfazer; vai ao projeto anterior; último excluível (card).
- Mensagens: "Dê um nome ao projeto" e "Já existe um projeto com esse nome" (card).
- Regras de nome, rotas e exclusão em transação: ver 01.

## Decisões tomadas sem consulta

- A confirmação usa as contagens da lista (`laneCount`, `cardCount`), que a spec 02 mantém atualizadas; a contagem do servidor é a que apaga.
- Depois de excluir, a navegação usa o projeto anterior da lista no momento da confirmação; se o servidor recusar, a página nem sai do lugar (a navegação só acontece depois da resposta, a remoção na lista é que é otimista).
- Menu ⋯ sem "Excluir" desabilitado: com um só projeto a exclusão continua permitida (card).
- Criar não é otimista (a navegação precisa do id do servidor); só excluir é otimista.
- Testes antigos que mudam: nenhum além do que a spec 02 já ajustou; o `layout-navegacao.spec.ts` (ordem do Tab) ganha a parada do campo só quando aberto, sem mudar o resto.
- `useRouter` de `next/navigation` lança fora do Next: o `vitest.setup.ts` ganhou um mock padrão (`useRouter` com `push`/`replace`, `usePathname` `/kanban`) e o `app-shell.test.tsx` ganhou `useRouter` no mock dele (só preparo, expectativas intactas).
- O ⋯ do projeto tem alvo de `44px` (não `2.75rem`, que com a raiz a 80% dá 35 px) em desktop e celular.
- O cabeçalho ganhou `ProjetoCabecalho` (menu, renomear, confirmação); o quadro guarda o último projeto visto da lista para o cabeçalho não piscar enquanto a exclusão otimista espera o servidor; `QuadroDoProjeto` usa `key` por projeto.
- Foco no título depois de criar/excluir: pedido por variável de módulo (`projetos/foco-titulo.ts`) cumprido quando o quadro (ou o estado vazio) do destino monta; o estado vazio abre o campo da barra por evento do `window` (a lista mora fora da página).
- CA-10/CA-12 na jornada usam um servidor de projetos simulado (`page.route`): a lista do e2e é compartilhada e esvaziá-la apagaria dados de outros testes.
