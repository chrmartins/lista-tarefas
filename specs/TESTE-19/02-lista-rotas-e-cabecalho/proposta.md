# Lista de projetos, rotas e cabeçalho do quadro

Card: TESTE-19
Base: 620931f2d09d506592d8e8cc758ffab04b2f8fac
Aprovação visual: não

## Contexto

Com a API de projetos pronta (spec 01), a web passa a ter um quadro por projeto: lista na barra lateral, endereço `/kanban/<id>` e cabeçalho com o nome do projeto. Criar, renomear e excluir ficam na spec 03; aqui a pessoa já navega entre projetos (criados pela API ou pela migração).

## O que muda

- API: sai a rota de transição (`GET /api/kanban`, `POST /api/kanban/lanes`); os testes `kanban.e2e-spec.ts` e `kanban-cartoes.e2e-spec.ts` passam a usar `/boards/:id` (criam o projeto no `beforeEach`).
- Web, domínio `kanban`: subpasta nova `projetos/` com a lista da barra lateral (`ProjectList`), o estado vazio e "Projeto não encontrado", exportados por `index.ts`. `app/app-shell.tsx` mostra `ProjectList` embaixo do item "Kanban", em toda página, importando só pelo `index.ts`.
- Rotas: `app/kanban/[id]/page.tsx` (params assíncronos: `use(params)` num componente cliente, ver `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/dynamic-routes.md`) abre `KanbanBoard boardId`; `app/kanban/page.tsx` redireciona para o primeiro projeto ou mostra o estado vazio.
- Dados: `kanban-api.ts`/`use-board.ts` passam a ler `GET /boards/:id` e criar raia em `/boards/:id/lanes`; chave de cache `['kanban','board',id]` por projeto; nova consulta `['kanban','projects']` para a lista. Escrever cartão ou raia atualiza a contagem do projeto na lista.
- Cabeçalho (`kanban-header.tsx`): `h2` com o nome do projeto e "Kanban" pequeno embaixo (`--color-muted`, `--type-small`, como a dica do Mural). O ⋯ "Ações do projeto" vem na spec 03.
- `DESIGN.md`: seção do Kanban ganha as regras de lista de projetos, rotas e cabeçalho (cada uma com o porquê); a spec 03 acrescenta as de criar, renomear e excluir.

## Fora do escopo

Criar, renomear e excluir projeto (spec 03); botão "Novo projeto" do estado vazio (spec 03); mover cartão entre projetos; reordenar projetos.

## Critérios de aceite

- **CA-1** Dado três projetos, quando a barra lateral carrega, então abaixo de "Kanban" há um link por projeto, por ordem de criação, cada um com o nome e o número de cartões, e "+ Novo projeto" no fim (o botão só aparece; a ação é da spec 03).
- **CA-2** Dado `/kanban/2`, quando a página abre, então o projeto 2 tem `aria-current="page"`, "Kanban" também tem `aria-current="page"` (seção ativa) e os outros projetos não.
- **CA-3** Dado qualquer página (Tarefas, Kanban, Mural), quando a barra lateral abre, então a lista de projetos está lá; se a lista falhar ao carregar, aparece o aviso "Não foi possível carregar os projetos." com "Tentar de novo" e o resto do menu segue funcionando (acréscimo).
- **CA-4** Dado um projeto com nome longo, quando a lista renderiza, então o link tem `title` e nome acessível com o nome inteiro (o corte em reticências numa linha é visual).
- **CA-5** Dado o celular (375 px) com a gaveta aberta, quando a pessoa escolhe um projeto, então abre `/kanban/<id>`, a gaveta fecha e o foco volta ao botão do menu.
- **CA-6** Dado ao menos um projeto, quando abre `/kanban`, então redireciona para `/kanban/<primeiro>`; recarregar `/kanban/<id>` volta ao mesmo projeto.
- **CA-7** Dado nenhum projeto, quando abre `/kanban`, então aparece "Crie seu primeiro projeto" e "Cada projeto tem o próprio quadro.", sem a barra "Nova raia"/"Novo cartão" (o botão "Novo projeto" é da spec 03).
- **CA-8** Dado um id inexistente, excluído ou que não é número (`/kanban/999`, `/kanban/abc`), quando a página abre, então mostra "Projeto não encontrado" com o link para o primeiro projeto (ou para `/kanban`, se não houver nenhum), sem quebrar a tela.
- **CA-9** Dado o projeto "Reforma", quando o quadro abre, então o `h2` é "Reforma", "Kanban" aparece pequeno embaixo e o quadro mostra só as raias e cartões de "Reforma" (carregando e erro com "Tentar de novo" como hoje).
- **CA-10** Dado o projeto aberto, quando a pessoa cria raia e cartão, apaga um cartão ou move cartão, então tudo age nesse projeto (a raia é criada em `/boards/<id>/lanes`), "Mover para" e "Mover todos para" listam só raias dele, e a contagem do projeto na lista acompanha (acréscimo).
- **CA-11** Dado dois projetos com cartões, quando a pessoa troca de um para o outro pela barra lateral e recarrega, então cada quadro mostra os próprios cartões e a página volta ao mesmo projeto (jornada e2e).
- **CA-12** Dado a lista na barra lateral, quando o projeto está selecionado ou sob o mouse, então segue o protótipo: recuada, bloco selecionado como o da página atual, contagem em `--color-muted` à direita, tema claro e escuro (visual).

## Direção visual

Segue `specs/TESTE-19/prototipo/projetos.html` (lista recuada, contagem à direita, cabeçalho com nome e "Kanban" embaixo), com os tokens que já existem no `globals.css` (os nomes `--text-*` do protótipo mapeiam para `--color-*` do app; nenhuma cor nova). Projeto selecionado usa o mesmo estilo de `.app-nav-link[aria-current="page"]`. O protótipo só mostra o escuro: o claro usa os mesmos tokens e é conferido no localhost. Celular: a lista fica dentro da gaveta, com alvo de toque de 44 px como os links do menu. Carregando e erro da lista: texto pequeno em `--color-muted` e botão fantasma, no recuo da lista.

## Decisões do desenvolvedor
- Ajuste feito pelo desenvolvedor fora do fluxo, depois da entrega: `.project-list-retry` em `kanban.css` com `padding-inline: 0.75rem` e margem negativa, alinhando "Tentar de novo" ao texto do erro. Manter. Visual, sem critério novo (cobre o CA-12 quando ele conferir).
- Spec aprovada com as 7 respostas sugeridas (ver 01).

- Rotas `/kanban/<id>`; `/kanban` redireciona ao primeiro ou mostra o vazio; id inexistente mostra "Projeto não encontrado" com o caminho ao primeiro (card).
- A lista aparece sempre, em qualquer página; no celular fica na gaveta e escolher fecha a gaveta (card).
- Projeto aberto com `aria-current="page"` e "Kanban" continua seção ativa (card).
- Desenho aprovado no protótipo; o "Kanban" pequeno embaixo do nome segue a dica do Mural (card).

## Decisões tomadas sem consulta

- Itens da lista são `Link` (navegação real, abrir em nova aba) e entram no `nav` "Principal"; o teste `CA-1` do `app-shell.test.tsx` (só três links) passa a conferir os links de topo, ignorando os projetos.
- A consulta da lista usa `staleTime: Infinity` e é invalidada depois de escrever cartão ou raia, como o quadro (sem polling).
- `/kanban` redireciona no cliente (`router.replace`) depois de a lista carregar: o servidor Next não enxerga a API em tempo de build; enquanto carrega mostra o estado de carregando do quadro.
- Id que não é inteiro positivo nem chama a API: vai direto a "Projeto não encontrado".
- Testes antigos que mudam: os `*-api.ts` de `domains/kanban/tests` e os testes que montam `<KanbanBoard />` passam a montar `<KanbanBoard boardId={1} />` e a simular `/api/kanban/boards/1` (só o preparo); `app-shell.test.tsx` (mock de `fetch` devolve lista e `usePathname`); e2e `jornada-kanban`, `layout-kanban-*`, `acessibilidade`, `tema-claro`, `layout-navegacao` e `alvos-de-toque` criam um projeto pela API antes (helper novo `apps/e2e/tests/projetos.ts`, nome único com `Date.now()`) e abrem `/kanban/<id>`.
- `app/kanban/[id]/page.tsx` é página de servidor (`await params`) e entrega o id a `QuadroDoProjeto` (cliente), em vez de `use(params)` na própria página: com página cliente o Next fazia navegação completa (recarregava) ao clicar num projeto; a troca mantém a navegação do lado do cliente.
- O nome do projeto no cabeçalho vem da lista de projetos (a resposta do quadro não traz o nome); enquanto a lista não chega, o `h2` mostra "Kanban" sem a dica.
- A gaveta do celular devolve o foco ao botão do menu depois que a página muda (o Next move o foco ao conteúdo novo e tirava o foco do botão).
- Testes antigos: `CA-14` (barra junto do título) passa a achar o `h2` pelo nome do projeto; os que contavam `GET` do quadro passam a contar só o do quadro; `quadro-estados` `CA-3` responde por endereço; `jornada-mural` filtra os links de topo; `CA-13`/`CA-14` e outros e2e criam o projeto antes de abrir a tela.
- "+ Novo projeto" aparece só depois que a lista carrega e ainda não faz nada (spec 03).
