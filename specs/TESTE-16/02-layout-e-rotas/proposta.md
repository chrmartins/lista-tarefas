# Layout com cabeçalho, barra lateral e rotas /tarefas e /kanban

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904
Aprovação visual: sim

## Contexto

Hoje o app é uma página só (`/`), com título e indicador da API dentro da página. O Kanban precisa de um layout que sirva aos dois domínios. Esta spec entrega o layout e as duas rotas; o `/kanban` ainda mostra só o título da página (o quadro vem na 05). A agenda não muda de comportamento.

## O que muda

- Layout em `app/`: cabeçalho (nome "Lista de tarefas" em `h1` e o `ApiStatus`), barra lateral com `nav` de dois links (Tarefas, Kanban) e área central.
- Rotas `app/tarefas/page.tsx` (a agenda: `TodosPanel includeOverdue`) e `app/kanban/page.tsx` (título "Kanban" em `h2` e um texto de espaço reservado). `app/page.tsx` redireciona para `/tarefas`.
- O link da página atual leva `aria-current="page"`; recarregar mantém o endereço.
- Celular (< 768 px): a barra lateral vira gaveta aberta por um botão no cabeçalho ("Abrir menu", `aria-expanded`); Esc e toque fora fecham, e o foco volta ao botão; escolher um item fecha a gaveta. Desktop: sempre visível, sem o botão.
- O `.page-shell`/`.hero` atuais viram o layout (o recuo lateral do cabeçalho segue o do cartão da agenda).
- `test:qa` passa a rodar também a jornada nova.
- `DESIGN.md` ganha as regras do layout.

## Fora do escopo

- O quadro, as raias e os cartões (05 em diante).
- Recolher a barra lateral no desktop, ícones de marca, tema claro, mais de dois itens.
- Mudar qualquer coisa dentro da agenda.

## Direção visual

- **Referências:** nenhuma imagem; segue o design system atual (`DESIGN.md`), tema único escuro.
- **Tokens (mantém o atual):** fundo da página e do cabeçalho `--color-backdrop` `#161616`; barra lateral `--color-surface` `#2B3042`; texto `--color-ink` `#E4DED8` (9,8:1 sobre a superfície, 13,6:1 sobre o fundo); texto secundário `--color-muted` `#939DA3` (4,7:1 sobre a superfície); item da página atual como o dia aberto da agenda: bloco caramelo `#B99B7D` com texto `#212433` (par já documentado AA); foco `--color-focus` caramelo (5,0:1 sobre a superfície); raio `--radius-sm` 6 px; fonte `--font-ui`, peso máximo 600.
- **Layout:** desktop: cabeçalho no topo (título à esquerda, status da API à direita, mesma linha de recuo do cartão), barra lateral de 14rem (≈180 px) à esquerda colada ao cabeçalho, área central ocupa o resto e mantém a largura máxima de 94rem da agenda. Celular: cabeçalho com botão de menu à esquerda, título e status; a gaveta entra da esquerda (largura `min(18rem, 85vw)`) sobre um fundo escurecido; área central com a margem atual do celular.
- **Temas:** só escuro, como hoje.

## Critérios de aceite

- **CA-1** Dado o app aberto na raiz `/`, quando a página carrega, então o endereço vira `/tarefas` e a agenda aparece
- **CA-2** Dado o app aberto, quando se vai a `/tarefas` e a `/kanban`, então cada endereço mostra a sua página (agenda; título "Kanban") dentro do mesmo cabeçalho e da mesma barra lateral
- **CA-3** Dado qualquer página, quando ela carrega, então o cabeçalho mostra "Lista de tarefas" (`h1`) e o indicador da API (`role="status"`, "API: ok" com a API de pé)
- **CA-4** Dado que a barra lateral tem os links "Tarefas" e "Kanban" em um `nav` com nome acessível, quando se está em uma das páginas, então só o link dela tem `aria-current="page"`
- **CA-5** Dado `/tarefas`, quando se clica em "Kanban", então vai a `/kanban` sem recarregar a página inteira, o item marcado muda, e recarregar mantém o endereço e o item marcado
- **CA-6** Dado o desktop (1280 px), quando a página abre, então a barra lateral fica visível e não existe o botão de abrir menu
- **CA-7** Dado o celular (375 px), quando a página abre, então a barra lateral não está à vista e o cabeçalho tem o botão "Abrir menu" (`aria-expanded="false"`); ao ativá-lo, a gaveta abre (`aria-expanded="true"`) e o foco entra nela
- **CA-8** Dada a gaveta aberta, quando se aperta Esc ou se toca fora dela, então ela fecha e o foco volta ao botão do cabeçalho
- **CA-9** Dada a gaveta aberta, quando se escolhe um item, então ela fecha e a página do item abre (acréscimo)
- **CA-10** Dada a gaveta fechada no celular, quando se percorre a página com Tab, então o foco nunca para nos links escondidos (acréscimo)
- **CA-11** Dada a agenda em `/tarefas`, quando se usa tudo o que ela já fazia, então os testes existentes passam sem mudar expectativa (só o caminho de importação e o preparo)
- **CA-12** Dado o layout no desktop e no celular, quando o desenvolvedor abre o localhost, então cabeçalho, barra lateral, gaveta e área central seguem a `## Direção visual` (visual)
- **CA-13** Dada a barra lateral no desktop (1280 px), quando se mede em `/tarefas` e em `/kanban`, mesmo com pouco conteúdo e depois de rolar a página, então ela vai do fim do cabeçalho ao fim da janela (altura = altura da janela − altura do cabeçalho), fica parada ao rolar (sticky), tem fundo `var(--color-surface)` e nenhum canto arredondado
- **CA-14** Dado o desktop, quando se mede o título "Lista de tarefas" e o texto dos itens da barra, então começam na mesma posição x (diferença de no máximo 1 px)
- **CA-15** Dado o celular (375 e 320 px), quando se mede o botão "Abrir menu", então ele mostra só o ícone de três linhas (lucide `Menu`), sem texto visível, mantém `aria-label="Abrir menu"`, mede pelo menos 44x44 px, e o título vem logo depois do ícone
- **CA-16** Dada a janela de 1280x450 em `/tarefas` e `/kanban`, quando se rola a página até o fim, então o cabeçalho continua com y = 0 (sticky, `top: 0`, fundo `var(--color-backdrop)`, acima do conteúdo e abaixo da gaveta e do fundo escurecido no celular) e a barra lateral vai do fim do cabeçalho até o fim da janela, sem faixa vazia (sticky, `top: var(--app-header-h)`)

## Decisões do desenvolvedor

- Card: cabeçalho com o nome do app e o indicador da API; barra lateral com "Tarefas" e "Kanban"; item da página atual com `aria-current="page"`; `/tarefas` e `/kanban`; `/` leva a `/tarefas`; recarregar mantém o endereço; gaveta no celular (botão no cabeçalho abre, Esc e toque fora fecham, foco volta ao botão); desktop sempre visível.
- Card: o layout fica em `app/` (layout e rotas); domínio não importa de outro domínio, só pelo `index.ts`.
- Aprovação visual: sim, nesta spec (primeira com tela).

- P1, aprovada como sugerida: ponto de corte do celular em 768 px; a gaveta entra pela esquerda sobre um fundo escurecido; o item escolhido fecha a gaveta.
- Página inicial: aprovado trocar o teste de `HomePage` pelo do `AppShell` em `api-status.test.tsx` (mesmos dois expects: `h1` e "API: ok"), já que `/` passa a redirecionar.

- P11, aprovada: o CSS da barra lateral usa só tokens (`var(--color-*)`), sem hex solto; os hex citados na direção visual são só a documentação dos valores dos tokens.

- Ajuste (conferência visual, 2026-12-12): (1) barra lateral no desktop ocupa a altura toda abaixo do cabeçalho, sticky, `height: calc(100dvh - altura do cabeçalho)`, fundo `var(--color-surface)`, sem cantos arredondados (hoje parece uma aba solta de 86 px); (2) o título começa no mesmo x do texto dos itens da barra (hoje 46 contra 19), o que substitui a decisão sem consulta de usar o recuo do cartão; (3) no celular o botão é só o ícone `Menu` do lucide, com `aria-label="Abrir menu"`, área mínima 44x44 e o título logo depois. Cada um com teste e2e que mede a caixa e falha antes da correção. Depois, nova parada para o desenvolvedor ver.

- Layout aprovado com um último ajuste (2026-12-12): cabeçalho sticky (`top: 0`, fundo `var(--color-backdrop)`, z-index acima do conteúdo e abaixo da gaveta e do fundo escurecido) e a barra sticky logo abaixo (`top: var(--app-header-h)`), sem a faixa vazia; altura de 72 px do cabeçalho e ícone em SVG sem dependência aceitos. Sem nova parada por este ajuste: seguir com a revisão da 02 e a spec 03.

## Decisões tomadas sem consulta

- Ajuste: o ícone `Menu` é SVG em linha (traços do lucide), como os outros ícones do projeto; `lucide-react` não está instalado e não se acrescentou dependência. O cabeçalho passou a ter altura fixa (`--app-header-h`, 4,5rem) e a barra ficava sticky em `top: 0`, o que deixava uma faixa de 4,5rem abaixo dela ao rolar; substituído pelo ajuste 6 (cabeçalho sticky e barra com `top: var(--app-header-h)`, sem faixa).
- A barra lateral é um componente de `app/` (`app/app-shell.tsx`, client) usado pelo `layout.tsx`; usa `usePathname()` para o `aria-current`. Pelo `Providers` já existente.
- `/` redireciona com `redirect('/tarefas')` em `app/page.tsx` (rota ainda existe, sem `next.config`): vale com `next start` no e2e.
- Cabeçalho mantém o texto "Lista de tarefas" em `h1` (os testes atuais procuram esse `heading`); o título de cada página é `h2`.
- A gaveta fechada usa `inert` (e não só `display`) para tirar os links do Tab e do leitor de tela.
- `api-status.test.tsx` hoje testa `HomePage` (`@/app/page`); como a página passa a redirecionar, esse teste vira o teste do `AppShell` (mesmos dois expects: `h1` e "API: ok"). Mudança no preparo, registrada aqui.
- Jornada e2e do card nasce aqui em `apps/e2e/tests/jornada-kanban.spec.ts` (passos de navegação) e é estendida pelas specs 05 a 09; o que só o navegador prova no celular (gaveta) fica em `layout-navegacao.spec.ts`.
- `/kanban` mostra um texto de espaço reservado ("O quadro chega em breve") que a 05 troca pelo quadro; ele nunca vai para produção sem a 05 no mesmo card.
- Links da barra são filhos diretos do `nav` (sem `ul/li`): `acessibilidade.spec.ts` usa `getByRole('listitem')` sem escopo e quebraria; assim nenhum teste antigo mudou.
- O fundo da gaveta fecha no `click` (não no `pointerdown`): no `pointerdown` o navegador tira o foco do botão depois do handler.
- No celular, "gaveta fechada" vale a partir da hidratação (`inert` via `matchMedia`); antes dela o CSS (`visibility: hidden`) já tira os links do Tab.
