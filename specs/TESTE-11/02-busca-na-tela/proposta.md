# Campo de busca e resultados na tela

Card: TESTE-11
Base: 1020ee083b972047da9af192f2efeb4efda917e7
Aprovação visual: não

## Contexto

Com `GET /api/todos/search` pronto (spec `01-api-busca`), a tela ganha o campo de busca. A busca vale para todas as tarefas, de qualquer data, e os resultados são só leitura: clicar num resultado abre o dia daquela tarefa, onde ela já tem todas as ações. O menu "Filtros" (status e importância) passa a alimentar os parâmetros da busca e filtra no servidor. Depende da spec 01 (contrato `TodoSearchResponse`, `todoSearchQuerySchema`, `SEARCH_LIMIT`).

## O que muda

- **Barra (`todos-panel.tsx`):** campo "Buscar tarefas" sempre à vista, fantasma, nas três visões; no HTML vem logo depois do menu "Filtros" (a ordem do Tab continua a visual). No celular a barra quebra e o campo fica numa linha própria, na largura toda. Com texto, aparece o botão "×" (nome acessível "Limpar busca"). O campo aceita até 200 caracteres.
- **Hook `useTodoSearch({ texto, status, priority })`** (arquivo novo `use-todo-search.ts`, TanStack Query, chave `['todos-search', texto, status, priority]`, fora do prefixo `['todos']` dos caches da agenda):
  - chama `GET /api/todos/search?q=&status=&priority=` com o texto aparado; `status` e `priority` só vão quando o filtro não é "Todas" (`Pendentes` → `pendentes`, `Concluídas` → `concluidas`; importância com o mesmo valor do contrato);
  - espera 300 ms depois da última tecla; **trocar um filtro dispara na hora** (clique discreto, sem espera); Enter envia o texto na hora;
  - texto vazio ou só espaços não faz pedido;
  - um pedido novo cancela o anterior (`AbortSignal`) e uma resposta antiga nunca sobrescreve a mais recente (texto ou filtro mudou);
  - sem nova tentativa automática (`retry: false`) e sem cache entre buscas (`gcTime: 0`): abrir a mesma busca de novo consulta de novo.
  - Valida o corpo com `todoSearchResponseSchema`; erro de rede, 4xx, 5xx ou corpo inválido viram `SEARCH_ERROR = 'Não foi possível buscar as tarefas. Tente novamente.'`.
- **Modo busca:** com texto (aparado, não vazio), os resultados substituem faixa de dias, calendário, formulário de nova tarefa e "Minha lista". A barra (Dia/Semana/Mês, Mês e ano, Filtros, campo) continua à vista.
  - Enquanto espera ou consulta: `role="status"` "Buscando…" (sem lista).
  - Resultados: `<ul aria-label="Resultados da busca">` na ordem da API (data planejada decrescente); cada linha é um botão com título, data planejada (`dd/mm/aaaa`), importância em texto (Alta com ▲) e "Concluída" quando for o caso. Sem checkbox, Detalhes, lixeira nem seletor de importância. **Nenhum filtro é aplicado no cliente sobre os resultados.**
  - Nada encontrado: "Nenhuma tarefa encontrada para «texto»" e, com algum filtro ativo, a dica "Há filtros ativos: experimente outra opção em Filtros." Falha: `role="alert"` com `SEARCH_ERROR`, texto do campo mantido; mudar o texto, mudar um filtro ou apertar Enter tenta de novo.
- **Filtros:** o menu "Filtros" (e o contador `Filtros N`) fica à vista em todo o modo busca, mesmo com zero resultados (para dar para remover o filtro); os mesmos filtros do store da agenda alimentam a busca e valem de novo na agenda ao sair dela.
- **Contador** (`role="status"` junto do título "Resultados"), calculado sobre o total já filtrado devolvido pelo servidor: `N resultados` (`1 resultado`), com N pt-BR, quando N ≤ 50; `mostrando 50 de N` quando N > 50.
- **Sair da busca:** "×", Esc no campo (foco fica no campo), ou escolher Dia/Semana/Mês ou um mês no menu "Mês e ano" limpam o campo e voltam à agenda (na visão escolhida; nos dois primeiros, na visão e no dia em que estava).
- **Abrir um resultado:** abre a visão Dia na data da tarefa, limpa o campo e leva o foco ao checkbox da tarefa.
- CSS em `globals.css` (campo, "×", resultados, contador), `DESIGN.md` (regra da busca e dos filtros do servidor), `.github/skills/web-next/SKILL.md` só se o padrão do hook valer como guia (opcional).

## Fora do escopo

- Concluir, abrir Detalhes, editar, excluir ou desfazer exclusão dentro dos resultados.
- Paginação além dos 50 primeiros, destaque do trecho, histórico, atalho global (`/`, Ctrl+K), busca persistida ao recarregar.
- Mudar a agenda, a API ou o contrato (spec 01).
- Screenshots e aprovação visual.

## Critérios de aceite

- **CA-1** Dado a agenda aberta em qualquer visão, quando a pessoa digita no campo "Buscar tarefas", então um único `GET /api/todos/search?q=<texto aparado>` sai 300 ms depois da última tecla (Enter envia na hora), "Buscando…" aparece enquanto espera e consulta, e texto vazio ou só com espaços não faz pedido e mantém a agenda
- **CA-2** Dado a busca com resultados, quando a resposta chega, então a lista mostra uma linha por tarefa, na ordem da API, com título, data planejada, importância em texto e "Concluída" quando for o caso, sem checkbox, Detalhes, lixeira nem seletor de importância, e a faixa de dias, o calendário, o formulário e "Minha lista" saem da tela
- **CA-3** Dado os resultados e o menu "Filtros", quando a pessoa escolhe um status ou uma importância, então um novo pedido sai na hora com `status` e/ou `priority` (ausentes em "Todas"), a lista mostra o que o servidor devolveu sem filtrar de novo no cliente, e o menu continua à vista mesmo com zero resultados (com a dica dos filtros ativos no vazio)
- **CA-4** Dado resultados e o contador, quando N (total já filtrado do servidor) ≤ 50, então mostra "N resultados" ("1 resultado" no singular, N com separador de milhar pt-BR); quando N > 50, "mostrando 50 de N"
- **CA-5** Dado uma busca sem correspondência ou uma API que falha, quando a resposta chega, então "Nenhuma tarefa encontrada para «texto»" aparece no primeiro caso e, no segundo, um `role="alert"` "Não foi possível buscar as tarefas. Tente novamente." com o texto digitado mantido; mudar o texto, mudar um filtro ou apertar Enter faz novo pedido e a lista nova substitui o alerta
- **CA-6** Dado dois pedidos em voo (digitou "ab", depois "abc"; ou trocou o filtro com um pedido ainda em voo), quando a resposta do mais novo chega antes da do mais velho, então a lista mostra só a do mais novo e a do mais velho nunca a sobrescreve; o pedido antigo é cancelado (`AbortSignal`)
- **CA-7** Dado uma busca aberta, quando a pessoa aperta "×", Esc no campo ou escolhe Dia, Semana, Mês ou um mês em "Mês e ano", então o campo fica vazio e a agenda volta (no mesmo dia e na mesma visão no "×" e no Esc, e na visão escolhida nos outros), o foco fica no campo no "×" e no Esc, e a resposta que chegar depois não reabre os resultados
- **CA-8** Dado um resultado de outro dia (qualquer visão), quando a pessoa clica nele, então a visão Dia abre na data da tarefa, o campo é limpo e o foco vai ao checkbox da tarefa
- **CA-9** Dado a barra e os resultados, quando se olha o campo, o "×", as linhas e o contador, então seguem o tema escuro e o visual limpo do `DESIGN.md` (campo fantasma, texto legível AA, foco visível, alvos de 36 px no toque, campo de 16 px no toque) (visual)

## Decisões do desenvolvedor

- Resultados só leitura (título, data planejada, importância); sem concluir, Detalhes nem excluir; clicar no resultado abre o dia da tarefa.
- Campo sempre à vista na barra, nas três visões, logo depois do "Filtros" no HTML; no celular, em linha própria; "×" e Esc limpam.
- A busca dispara ao digitar, com 300 ms de espera e a partir de 1 caractere (aparado); Enter envia na hora; sem botão "Buscar"; "Buscando…" enquanto consulta.
- "Nenhuma tarefa encontrada para «texto»"; falha da API com alerta em português mantendo o texto digitado.
- **O menu "Filtros" passa a alimentar os parâmetros `status` e `priority` da busca e filtra no servidor; a chave de consulta do hook inclui os filtros; nada é filtrado no cliente sobre os resultados.** (Substitui a ideia anterior de filtrar no cliente os 50 carregados e a mensagem "Os filtros valem só entre os 50 mais recentes.")
- Contador "N resultados" quando cabe tudo e "mostrando 50 de N" quando N > 50, calculado sobre o total já filtrado.
- Resposta antiga nunca sobrescreve a mais recente.
- Fora do escopo: excluir e Desfazer nos resultados.
- Sem screenshots e sem aprovação visual (padrão).

## Decisões tomadas sem consulta

- **Troca de filtro sem espera:** é um clique, não digitação; só o texto tem os 300 ms.
- **Filtros à vista com zero resultados:** com o servidor filtrando, um filtro pode zerar a lista; sem o menu a pessoa ficaria sem como removê-lo. O vazio ganha a dica "Há filtros ativos: experimente outra opção em Filtros."
- **Filtros compartilhados com a agenda:** o mesmo estado (store) alimenta a agenda e a busca; o filtro escolhido durante a busca continua valendo na agenda ao sair. Evita um segundo conjunto de filtros e de menus.
- **Abrir o resultado limpa a busca:** a pessoa chega ao dia com a agenda normal e a tarefa disponível para agir; o foco vai ao checkbox (o mesmo destino de outros fluxos, como o Desfazer).
- **Escolher Dia/Semana/Mês ou mês encerra a busca:** os controles da barra continuam à vista, e deixá-los mudar a visão por baixo dos resultados deixaria a tela sem efeito visível.
- **Lista oculta enquanto "Buscando…":** não mostra resultados do texto ou dos filtros anteriores, para o campo e a lista nunca divergirem.
- **Sem cache entre buscas (`gcTime: 0`) e chave `['todos-search', …]`:** a busca não passa pelos caches da agenda (`['todos', …]`, que o restore e o PATCH atualizam) e sempre reflete o servidor ao ser aberta de novo.
- **Importância em texto** (Alta com ▲), como no resto do app: nunca só por cor.
- **Teste de Tab do `acessibilidade.spec.ts` (CA-12):** o campo novo ganha uma parada depois do menu Filtros e antes de "Semana anterior"; só esse trecho do teste muda.
- **Jornada:** passos novos ao fim do teste longo de `jornada-agenda.spec.ts`, com título único (uuid) e a tarefa criada pela API numa data distante.
- **Teste de CA-1 sem `await` no `advance(299)`:** esperar o `act` deixa o relógio real andar e disparar o timer de 300 ms antes da conferência.
- **Campo fantasma com fundo `--color-surface` em repouso:** garante placeholder (`--color-placeholder`) com contraste AA; no foco vira `--color-field`.

## Direção visual

- **Referências:** nenhuma imagem; mantém o design system atual (`DESIGN.md`, tema único escuro).
- **Tokens:** mantém os atuais. Campo fantasma (sem borda até o foco, fundo discreto em `--color-field`), texto `--color-ink`, placeholder e contador em `--color-muted`, data e importância nas linhas em `--color-muted`, foco de 2 px caramelo como no campo de nova tarefa (`outline-offset: -1px`), cantos `--radius-sm`, peso até 600. O implementador confere os contrastes novos (placeholder e texto secundário sobre o fundo) e usa só tokens de `:root`.
- **Layout:** barra com Dia/Semana/Mês à esquerda e, à direita, Mês e ano, Filtros e o campo; no celular a barra quebra na ordem do HTML e o campo ocupa a linha de baixo, inteira. Abaixo da barra, no modo busca: título "Resultados" com o contador e a lista em bloco único com separadores finos (como a lista do Dia); cada linha com título e, abaixo ou à direita, data e importância.
- **Temas:** só o escuro, como o projeto.
