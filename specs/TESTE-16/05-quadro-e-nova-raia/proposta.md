# Quadro na tela e criar raia

Card: TESTE-16
Base: 51296c651f7752612e492818cf28858acf3c5904
Aprovação visual: sim

## Contexto

Com o layout (02) e a API (03, 04) prontos, nasce o domínio `apps/web/src/domains/kanban/`. Esta spec mostra o quadro em `/kanban` (raias lado a lado, nome, contagem e cartões na ordem, com os estados carregando, erro e raia vazia) e deixa criar raias. É a segunda parada de aprovação visual: o desenvolvedor confere o quadro no localhost.

## O que muda

- Domínio `domains/kanban/` com `index.ts` (exporta `KanbanBoard`), `kanban.css` (começa com `@reference "tailwindcss/theme.css";`), e subpastas por assunto: `dados/` (`kanban-api.ts` com as chamadas, `use-board.ts` com TanStack Query e atualização otimista), `quadro/` (o quadro e a raia), `raia/` (criar raia) e `tests/`. Usa o menu, `.icon-button` e os estados compartilhados da 01.
- `app/kanban/page.tsx` troca o texto reservado da 02 pelo quadro.
- Quadro: raias lado a lado, cada uma uma região com nome acessível, mostrando nome, quantidade de cartões (`pt-BR`, `tabular-nums`) e a lista de cartões na ordem (só leitura aqui: título; os controles dos cartões vêm na 06).
- Carregando (`role="status"`, esqueleto), erro ao carregar (`role="alert"` com "Tentar de novo") e raia sem cartões (texto curto "Nenhum cartão").
- Celular: o quadro rola na horizontal, raia a raia (`scroll-snap`), sem a página rolar de lado.
- Criar raia: coluna "Nova raia" no fim do quadro que vira um campo (Enter cria, Esc cancela); otimista; com 10 raias o botão fica desabilitado com o motivo à vista.
- A jornada e2e `jornada-kanban.spec.ts` ganha os passos do quadro e de criar raia.

## Direção visual

- **Referências:** nenhuma imagem; mantém o design system atual (`DESIGN.md`).
- **Tokens (só tokens, sem hex solto no CSS):** fundo da página `var(--color-backdrop)`; raia `var(--color-surface)`, raio 6 px; cartão `var(--color-canvas)` com borda `var(--color-line)`; título da raia e do cartão em `var(--color-ink)`; contagem e texto da raia vazia em `var(--color-muted)`; botão de criar raia e "Novo cartão" fantasmas (sem borda até o foco); foco `var(--color-focus)`; peso máximo 600; sem sombras. Contrastes com os valores reais dos tokens (`globals.css`): borda sobre a raia 3,04:1 e sobre o cartão 3,57:1; `ink` 9,81:1 sobre a raia e 11,53:1 sobre o cartão; `muted` 4,73:1 sobre a raia e 5,56:1 sobre o cartão (todos acima do mínimo).
- **Layout:** `h2` "Kanban" no alto da área central; abaixo, o quadro em uma linha de raias com `gap` de `--space-3`; cada raia com cabeçalho (nome à esquerda, contagem ao lado, espaço para o menu da 08 à direita), lista de cartões e, no fim, a coluna "Nova raia" (mesma altura mínima das raias). Raia com largura `min(20rem, 85vw)`. Cartão com o título inteiro (quebra a linha, sem corte), padding `--space-3`.
- **Celular:** o quadro vira uma faixa com rolagem horizontal e `scroll-snap-type: x mandatory` (cada raia `scroll-snap-align: start`); a página não rola de lado; margem lateral igual à da agenda.
- **Temas:** só escuro.

## Fora do escopo

- Criar, abrir, editar, excluir ou mover cartão (06 a 09).
- Menu da raia, renomear, mover e apagar raia (08).
- Arrastar.

## Critérios de aceite

- **CA-1** Dada a API com o quadro padrão, quando se abre `/kanban`, então as raias "A fazer", "Fazendo" e "Feito" aparecem lado a lado, na ordem, cada uma como região de nome igual ao da raia, com a quantidade de cartões e os cartões na ordem
- **CA-2** Dada a resposta da API ainda pendente, quando a página abre, então aparece o estado de carregando (`role="status"`) e nenhuma raia
- **CA-3** Dado que a API falha ao carregar o quadro, quando a página abre, então aparece o erro (`role="alert"`) com "Tentar de novo"; ao ativá-lo e a API responder, o quadro aparece e o erro some
- **CA-4** Dada uma raia sem cartões, quando o quadro aparece, então ela mostra "Nenhum cartão" e a contagem 0
- **CA-5** Dado o celular (375 px) com o quadro de três raias, quando se arrasta o quadro com o dedo na horizontal, então só o quadro rola (a página não ganha rolagem horizontal) e a rolagem para no início de uma raia
- **CA-6** Dado o quadro, quando se escreve um nome válido (1 a 50, aparado) em "Nova raia" e se confirma com Enter ou com o botão, então a raia aparece no fim na hora, o campo fecha e, ao recarregar, a raia continua lá
- **CA-7** Dado o campo de nova raia, quando o nome está vazio ou só tem espaços, então aparece a mensagem de erro e nada é enviado; o campo não aceita mais de 50 caracteres
- **CA-8** Dadas 10 raias, quando se olha o controle de criar, então ele está desabilitado e o motivo ("Limite de 10 raias") aparece à vista, sem depender de foco ou hover
- **CA-9** Dado que a API recusa a criação (400, 409 ou falha de rede), quando se confirma o nome, então a raia otimista some, o nome digitado volta ao campo e aparece uma mensagem de erro visível (`role="alert"`)
- **CA-10** Dado o campo de nova raia, quando se aperta Enter duas vezes seguidas ou se clica duas vezes no botão, então só uma requisição é enviada e só uma raia é criada (acréscimo)
- **CA-11** Dado o quadro carregado, quando se lê a página por leitor de tela, então as raias são regiões nomeadas, os cartões são itens de uma lista e a contagem faz parte do nome ou da descrição da região (acréscimo)
- **CA-12** Dado o quadro no desktop e no celular, quando o desenvolvedor abre o localhost, então raias, cartões, estados e o celular seguem a `## Direção visual` (visual)
- **CA-13** Dado o campo de "Nova raia" aberto, quando ele fecha por Esc, por "Cancelar" ou depois de criar a raia, então o foco volta ao botão "+ Nova raia" (e não ao `body`)
- **CA-14** Dado o quadro carregando, quando a tela mostra o estado de carregamento, então aparecem três blocos com a forma de raia (largura da raia, fundo `var(--color-surface)`, raio 6 px, só tokens, sem animação nova) e nenhuma linha de esqueleto da lista; o texto "Carregando o quadro…" continua para leitor de tela
- **CA-15** Dado o quadro a 1280 px, quando há 3 raias, então as três têm a mesma largura e a borda direita da última fica a no máximo 1 px da borda direita do botão "+ Novo cartão"; com 10 raias, cada uma tem 20rem e o quadro rola na horizontal; a 375 px nada muda (uma raia por vez, com encaixe no início); o esqueleto de carregamento segue a mesma regra

## Decisões do desenvolvedor

- Card: um quadro só; raias lado a lado; no celular o quadro rola na horizontal, raia a raia, sem a página rolar de lado; cada raia mostra nome, quantidade de cartões e cartões na ordem; estados carregando, erro com "Tentar de novo" e raia vazia com texto curto; criar raia no fim do quadro, nome de 1 a 50 sem espaços nas pontas, até 10, e na 10ª o botão desabilitado com o motivo.
- Card: na tela as ações são otimistas e, se o servidor recusar, o estado volta e aparece mensagem visível.
- Card: domínio em `apps/web/src/domains/kanban/` com `index.ts` e `kanban.css` que começa com `@reference "tailwindcss/theme.css";`.
- Aprovação visual: sim, nesta spec (a do quadro).

- P4, aprovada como sugerida: "Nova raia" é uma coluna no fim do quadro, sempre à vista (também no toque), que vira um campo com "Criar" e "Cancelar"; Enter cria e Esc cancela; no limite, o botão fica desabilitado com o texto "Limite de 10 raias" ao lado.
- P12, aprovada como sugerida: visual da `## Direção visual` acima: raia na superfície azul-escura, cartão no tom do canvas com borda, largura de 20rem.
- P3, aprovada como sugerida: a raia cresce com os cartões e a página rola na vertical (sem rolagem dentro da raia); o "Novo cartão" da 06 fica no pé da raia.
- P8, aprovada como sugerida: o cartão mostra o título inteiro e, quando há descrição, um ícone discreto de texto (sem prévia da descrição), para o visual limpo do `DESIGN.md`. O ícone entra na 06 (aqui o cartão só tem título).

- P11, aprovada: o CSS do quadro e dos cartões usa só tokens (`--color-surface`, `--color-canvas`, `--color-line`), nenhum hex solto, porque `css.test.ts` conta hex soltos (máx. 8) e cor nova sem token quebra o `DESIGN.md`; raia com 20rem e tema só escuro.

- Quadro aprovado no visual, com dois ajustes (2026-12-12): (1) o foco volta ao botão "+ Nova raia" ao fechar o campo (Esc, Cancelar ou depois de criar), teste de componente para os três caminhos visto falhar antes; (2) o carregando troca o esqueleto de linhas por um esqueleto com a forma do quadro (três colunas da largura da raia, `var(--color-surface)`, raio 6 px, só tokens, sem animação nova), com o texto "Carregando o quadro…" para leitor de tela. O quadro rolando de lado a 1280 px com o campo aberto fica como está. Sem nova parada: seguir com a revisão da 05 e a spec 06.
- Raias esticadas (2026-12-12), substitui a largura fixa de 20rem da Direção visual: cada raia com `flex: 1 1 0` e `min-width` de 20rem (a de hoje, `min(20rem, 85vw)` no celular), sem largura máxima; com poucas raias dividem o quadro por igual e a última termina na borda direita da barra; quando não cabem, o quadro rola como hoje. O esqueleto de carregamento segue a mesma regra. Sem nova parada: seguir com suíte inteira, revisão e `pr.md`.

## Decisões tomadas sem consulta

- Cache do quadro em uma consulta só (`['kanban', 'board']`); a atualização otimista é `setQueryData` com retorno ao estado anterior em caso de erro, como a agenda faz.
- Id temporário (negativo) para a raia otimista; troca pelo id do servidor quando a resposta chega.
- Esta spec não mexe em `todos.css` nem em `globals.css` além do que a 01 deixou; o CSS do quadro é todo de `kanban.css`.
- `domains/estrutura.test.ts` passa a cobrir também `domains/kanban/` com o mesmo limite de 250 linhas por arquivo (regra que o projeto quer manter sempre).
- Jornada: cria uma raia com nome único (`Raia ${Date.now()}`) e a apaga no fim (a 08 traz o apagar), para o limite de 10 raias não estourar em `--repeat-each`; até lá, a jornada só cria a raia quando há menos de 10 e a spec 08 fecha a limpeza.
- A contagem da raia é lida como descrição da região ("2 cartões", com o texto `sr-only`); a raia ganha `position: relative` para o texto escondido não vazar da faixa (o e2e do celular achou a página com 964 px de largura sem isso).
- `css.test.ts` passa a somar `kanban.css` nas regras de hex e de peso (só entrou uma fonte nova na soma, as expectativas não mudaram).
- A raia otimista tem id negativo e troca de id ao confirmar, então o elemento é recriado nessa troca (sem efeito visível; a 06 terá de cuidar do foco se um "Novo cartão" estiver aberto).
