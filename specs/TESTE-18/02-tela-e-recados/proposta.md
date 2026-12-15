# Mural: rota, moldura e recados na tela

Card: TESTE-18
Base: 752ce32a81af80a6fc51197913222301ad7a707e
Aprovação visual: não

## Contexto

Com a API da spec 01, esta entrega põe o Mural no app: o terceiro item do menu lateral, a rota `/mural`, a moldura (título, dica, painel com pontos) e os recados desenhados como no protótipo aprovado, com carregando, vazio e erro. Ainda só leitura: criar, editar e excluir vêm na 03; arrastar e redimensionar na 04; a grade do celular na 05.

## O que muda

- `app-shell.tsx`: item "Mural" (`/mural`) depois de "Kanban"; `app/mural/page.tsx` monta `MuralBoard` dentro de `section.app-page`, como o Kanban.
- Domínio novo `apps/web/src/domains/mural/`: `index.ts` (importa `mural.css` e exporta só `MuralBoard`), `mural.css` (começa com `@reference "tailwindcss/theme.css";`), subpastas `quadro/` (moldura, estados), `recado/` (o post-it), `dados/` (`mural-api.ts`, `use-mural.ts` com TanStack Query, chave `['mural', 'notes']`), `lib/` (geometria pura: rem, `x` exibido, altura do mural, rotação), `tests/`.
- Cabeçalho: `h2` "Mural" (`app-page-title`, `tabIndex={-1}`) e, abaixo, a dica "Arraste os recados para organizar; clique para editar." em `--color-muted` e `--type-small`.
- Painel `section` nomeada pelo título, em `--color-surface`, sem borda, raio 6 px, pontos de fundo (`radial-gradient` com o token `--color-mural-dot`), altura mínima 40rem que cresce até o recado mais baixo mais 6rem.
- Recado: `article` com `aria-labelledby` no texto; posição absoluta em rem (`left`, `top`, `width`, `height` por variáveis CSS), `z-index` do `z`, `data-color` com a cor, rotação de ±2° calculada do `id`, faixa de cola de 1,9rem no topo (o próprio papel com 7% do texto, `color-mix`, sem borda), sombra suave, texto `#17151C` em 1,2rem, peso 500, entrelinha 1,4, `white-space: pre-wrap`, `overflow-wrap: anywhere` e cortado na borda (`overflow: hidden`).
- Tokens novos no `globals.css` (os mesmos nos dois temas, exceto pontos e sombras): `--color-note-amarelo`, `--color-note-rosa`, `--color-note-menta`, `--color-note-ceu`, `--color-note-pessego`, `--color-note-ink`, `--color-mural-dot` e `--shadow-note`, `--shadow-note-lift`.
- Estados: carregando ("Carregando o mural…" para leitor de tela e o painel vazio, sem esqueleto de linhas), erro ("Não foi possível carregar o mural." com "Tentar de novo", `Alert` com `load-error`) e vazio ("Nenhum recado ainda" e "Use “Novo recado” para colar o primeiro.", centralizado no painel).
- `domains/estrutura.test.ts`: regras do mural (arquivos de até 250 linhas, CSS sem hex).
- `DESIGN.md`: seção "Mural" com a moldura, o recado e a exceção de cor (cada regra com o porquê); "Layout do app" passa a citar Tarefas, Kanban e Mural.
- `package.json` da raiz: `test:qa` inclui `tests/jornada-mural.spec.ts`.

## Fora do escopo

- "+ Novo recado", edição, menu ⋯, excluir e Desfazer (spec 03); arrastar, redimensionar, "Mover para frente" e "Tamanho" (spec 04); grade de 2 colunas e ordem no celular (spec 05).
- Esmaecido no fim do texto cortado, zoom e rolagem 2D do mural (fora do card).

## Critérios de aceite

- **CA-1** Dado o app aberto, quando a pessoa escolhe "Mural" na barra lateral (terceiro item, depois de "Kanban"), então a rota vira `/mural` sem recarregar, o item leva `aria-current="page"` (e os outros não) e a página mostra o `h2` "Mural" com a dica "Arraste os recados para organizar; clique para editar."
- **CA-2** Dado o `GET /api/notes` pendente, quando o Mural abre, então aparece o status "Carregando o mural…" e nenhum recado
- **CA-3** Dado o `GET /api/notes` com erro (500, rede ou corpo inválido), quando o Mural abre, então um `role="alert"` mostra "Não foi possível carregar o mural." com "Tentar de novo", que busca de novo e, dando certo, troca o alerta pelos recados
- **CA-4** Dado nenhum recado, quando o Mural abre, então o painel mostra "Nenhum recado ainda" e "Use “Novo recado” para colar o primeiro."
- **CA-5** Dado recados salvos, quando o Mural abre, então cada um é um `article` com o texto como nome acessível, na posição e no tamanho salvos (em rem), com a cor salva (`data-color`), o `z-index` da camada salva e uma rotação entre −2° e 2° que é sempre a mesma para o mesmo recado
- **CA-6** Dado um recado salvo além da borda direita de um mural mais estreito, quando o Mural abre, então ele aparece inteiro, encostado na borda direita, sem nenhum pedido à API; e um recado salvo abaixo do fim do mural faz o painel crescer para baixo até ele (acréscimo)
- **CA-7** Dado um recado de 280 caracteres em 11x11rem, quando o Mural abre, então o papel mantém os 11x11rem, o texto é cortado na borda do papel e nada rola dentro dele nem alarga o mural
- **CA-8** Dado os temas escuro e claro, quando o Mural abre, então o título, a dica e o vazio passam 4,5:1 contra o fundo real, e o texto de cada recado passa 4,5:1 sobre cada uma das cinco cores
- **CA-9** Dado o código do domínio, quando a suíte roda, então cada arquivo de `domains/mural/` tem até 250 linhas, o `mural.css` começa com `@reference "tailwindcss/theme.css";` e não tem nenhuma cor em hex (as cores dos recados só existem como tokens no `globals.css`)
- **CA-10** Dado recados nas cinco cores, quando a pessoa abre o Mural no escuro e no claro, então moldura, pontos, faixa de cola, sombra e rotação seguem `prototipo/cap-escuro-b.png` e `prototipo/cap-claro-b.png`, com as cores iguais nos dois temas (visual)

## Decisões do desenvolvedor

- Ver 01 (desenho aprovado, cores dos recados como exceção, texto cortado na borda, sem aprovação visual nem screenshots).

## Decisões tomadas sem consulta

- Texto do vazio: o do card ("Nenhum recado ainda"), com a linha do protótipo que diz o caminho ("Use “Novo recado” para colar o primeiro."); o protótipo dizia "Nenhum recado no mural".
- A dica sob o título vem do protótipo (o card não a cita); a versão do toque entra na spec 05.
- Rotação de cada recado calculada do `id` (função pura, de −2° a 2°), não gravada: o mesmo recado tem sempre a mesma inclinação, em qualquer aparelho.
- Recados ainda sem posição exibível (mural mais estreito) são só desenhados encostados; nada é gravado até a pessoa mexer (ver 01).
- Os pontos do fundo usam o token `--color-mural-dot`: `#45404F` no escuro (paleta) e `#9B93A4` no claro, como no protótipo aprovado — aprovado pelo dono (pergunta 4) (o `#9B93A4` é uma mistura, fora das seis cores; a alternativa da paleta é `#716879`, mais forte).
- Sombras do papel (`--shadow-note`, `--shadow-note-lift`) usam o `--color-shadow` que o projeto já tem, com os alfas do protótipo.
- Cabeçalho sem o recuo superior do protótipo (`padding-top` de 1rem): o título fica na mesma altura do "Kanban", que não tem esse recuo; o resto da moldura segue o protótipo.
- Texto do recado num `p` dentro do `article` (nome acessível por `aria-labelledby`); o botão de editar do protótipo entra na spec 03, junto com a edição.
- Papel e texto com `overflow: clip` (não `hidden`): o texto cortado não pode ser rolado nem por programa; o `.note-body` precisa de `min-height: 0`, porque `clip` não é contêiner de rolagem e o item flex cresceria até o texto.
- Largura do painel medida em rem com `ResizeObserver` (`quadro/use-largura-em-rem.ts`); sem medida (servidor, primeira pintura) o recado usa o `x` salvo.
- O teste do CA-1 no `app-shell.test.tsx` é novo (ordem e `href`); o `it.each` antigo (CA-4 do TESTE-16) ganhou a linha `/mural` e passou a conferir os outros dois itens em vez de um.
- Ordem no HTML: os recados vêm por `position` (a ordem da grade do celular); no desktop a camada vem do `z-index`, então a ordem do Tab segue a ordem da grade nas duas larguras.

## Direção visual

- **Referências:** segue `specs/TESTE-18/prototipo/` (variante B): `mural.html`, `cap-escuro-b.png`, `cap-claro-b.png`. Não redesenhar.
- **Tokens:** mantém os atuais para a moldura (`--color-backdrop`, `--color-surface`, `--color-ink`, `--color-muted`, `--radius-sm`, `--type-heading`, `--type-small`). Papel: Amarelo `#EFE3AC`, Rosa `#F0CAD6`, Menta `#C5E4D4`, Céu `#C6D8EE`, Pêssego `#F3D0B8`, texto `#17151C`: 14,0 / 12,2 / 13,3 / 12,5 / 12,5:1; faixa de cola (7% do texto sobre o papel): 10,6 a 12,2:1 com o texto. Moldura: título `#E2DDE7` sobre `#17151C` 13,6:1; dica `#AAA2B3` sobre `#17151C` 7,3:1 (claro: `#292531` sobre `#E2DDE7` 11,2:1). Pontos: 1,5:1 no escuro e 1,2:1 no claro (decorativos, abaixo de 3:1 de propósito).
- **Tipografia:** fonte da interface; título 600; texto do recado 1,2rem, peso 500 (o protótipo usa 500; o limite do projeto é 600).
- **Layout:** cabeçalho (título e dica à esquerda; o "+ Novo recado" entra à direita na 03), painel de largura toda abaixo, recados soltos em rem; raio 3 px no papel.
- **Temas:** escuro e claro; o papel é igual nos dois, a moldura segue os tokens.
- **Celular:** grade de 2 colunas na spec 05; até lá os recados ficam soltos também no celular.
