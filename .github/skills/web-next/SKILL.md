---
name: web-next
description: Ensina a implementar telas e funcionalidades no Next.js App Router deste monorepo. Use ao criar componentes, hooks, estados de carregamento ou chamadas à API no web.
---

# Funcionalidades web

1. Use `apps/web/src/app/` para rotas/layout e `apps/web/src/domains/<domínio>/` para UI e hooks de cada domínio (subpastas por assunto, `tests/`, `lib/` e `index.ts`; ver "Estrutura" no `AGENTS.md`), `components/` e `lib/` para o que é de todos os domínios.
2. Separe IO/estado do componente quando houver fluxo assíncrono; componente apresenta estados e encaminha eventos.
3. Acesse a API por caminho relativo `/api/...`; `next.config.ts` faz rewrite para a API e permite mudar a porta via `API_PORT`.
4. Tipos de payload vêm de `@lista-tarefas/contracts`. Tipos não validam a resposta em runtime; trate respostas externas como dados não confiáveis.
5. Exponha carregamento, erro e sucesso na UI. Associe labels aos campos e use roles/atributos ARIA adequados.
6. Consulte `apps/web/AGENTS.md` e a documentação instalada do Next em `node_modules/next/dist/docs/` antes de alterar código Next.

## Cuidados da interface

- Ao precisar preservar uma trava síncrona de envio duplo, confira quando a validação do formulário cede o controle: no formulário atual, `getValues()` e `safeParse` validam no evento antes de iniciar o POST.
- No Tailwind v4 atual, `globals.css` importa `theme.css` e `utilities.css` sem preflight para preservar o reset; mantenha regras base em camada para não sobrepor utilidades.
- Com movimento reduzido, `animation: none` cancela sem `animationend`: limpe estados que dependem do evento e não crie saídas dependentes dele. Animações iniciadas por `element.animate()` precisam ser canceladas explicitamente quando a preferência muda.
- Um filtro selecionado não deve depender apenas da cor: o atual inclui marca decorativa `aria-hidden`, preservando o nome acessível.
- A página Next é pré-renderizada no build: inicialize o dia local depois de hidratar e não consulte a API enquanto a data estiver vazia.
- `setQueryData` antes do primeiro GET cria cache considerado válido: preserve POSTs de outros dias fora da consulta até reconciliar por ID, sem ocultar erro de carga. Um PATCH de tarefa projetada (atrasada no Dia ou na Semana) também registra a confirmação na sessão de `plannedDate`; `setQueriesData` não reconcilia um GET de origem ainda sem dados.
- `setQueryData` também passa pelo `structuralSharing`, que retém o que o cache já tinha: para tirar de um dia em cache a tarefa que mudou de data, marque-a em `session.moved` antes e filtre no merge (`mergeWithSession` e `applyToCaches` em `domains/todos/dados/todos-cache.ts`). Só remover do array não basta.
- Na virada da meia-noite, atualize `today` e `date` numa única publicação do store, para não renderizar lista parcial entre os estados. A página usa `TodosPanel includeOverdue` para a consulta completa.
- `input type="month"` mostra o mês no idioma do navegador (inglês no Chromium sem locale); mantenha o título do mês em português ao lado.
- Controles de base ficam em `apps/web/src/components/ui/` (`Button`, `Input`, `Select`, `Textarea`, `Checkbox`, `Alert`): `Select` e `Checkbox` são os nativos, sem Radix. O `Button` é sempre um `<button>` (`type="button"` por padrão), sem `asChild`. Não capture o ponteiro nem use `stopPropagation` num controle dentro da linha arrastável: o arrasto decide pelo `onPointerDown` do `<li>` (`use-todo-drag.ts`).
- Controle de base com `w-full min-h-[3.2rem]` (`Select`, `Input`) pode estourar uma linha estreita (320 px). Na linha da tarefa, passe `className="w-auto min-h-0"`, como em `todo-item.tsx`. Se o `globals.css` definir a mesma propriedade para a classe, ela vence a utilidade.
- `Input` traz `flex-[1_1_12rem]` e `w-full`: dentro de um container flex, numa coluna ele estica na altura (campo com ~154 px) e numa linha empilha o campo ao lado. Passe `className="flex-none"` numa coluna e `w-auto` numa linha, como em `todo-details-edit.tsx` e `new-todo-form.tsx`.
- Limpar o `globals.css` (sem camada, vence as utilidades): remova só a declaração cujo valor é idêntico ao da utilidade do componente. `font: inherit` zera o `font-weight` da utilidade, então fica. Prove a limpeza com despejo de `getComputedStyle` antes e depois, num spec Playwright temporário (mock de `/api/todos`, mouse e toque, 375 e 1280 px), e apague o spec depois.
- Regra de `@media (pointer: coarse)` no `todos.css` (sem camada) tem a mesma força da base da classe: vence só se vier **depois** dela. Ponha o bloco de toque após as bases, senão o alvo fica com o tamanho da base (ex.: Detalhes com 24 px no toque).
- Ao mover regra para um arquivo que vem antes na cascata, leve junto toda regra de mesmo seletor e especificidade que a sobrescreve: o aviso `.load-error` ficou perdendo para o `.todo-error` (mesma especificidade, `margin`) e só a medição contra a base acusou (3,2 px); a suíte passava. `css.test.ts` confere a diretiva `@reference` nos arquivos de CSS.
- Fila de escritas otimistas (`apps/web/src/domains/kanban/dados/write-queue.ts`): cada escrita espera a anterior, e o pedido que falha desfaz só o que aquela ação mexeu, nunca o cache inteiro, que apagaria a escrita seguinte. Movimento de cartão (`use-card-move.ts`): não desfaz quando há outro movimento do mesmo cartão depois na fila (o "antes" já não vale), e qualquer falha marca o quadro para ser buscado de novo quando a fila esvazia. Raia (`use-lane-actions.ts`): a busca de novo só vem com 404 ou quando havia outra escrita na fila. Se a lógica servir a um segundo domínio, sobe para `lib/`.
- Filho de flex com `flex-basis` (`.kanban-lane`, `flex: 1 1 0` com `min-width: min(20rem, 85vw)`) alarga a faixa se o texto não quebra: dê `min-width: 0` ou `overflow-wrap: anywhere` ao filho (`.kanban-lane-name`). O e2e compara a largura de cada raia com a das outras.
- `overflow: clip` não cria contêiner de rolagem: num item flex o `min-height: auto` continua valendo o conteúdo, e o item cresce até o texto cortado. Dê `min-height: 0` explícito ao filho (`.note-body` em `domains/mural/mural.css`); com `overflow: hidden` o navegador já zera sozinho.
- Coluna sem altura própria (a raia tem só a altura do conteúdo): `elementFromPoint` abaixo do último cartão acerta o quadro, não a raia. `laneAt` (`apps/web/src/domains/kanban/arrastar/drop-position.ts`) cai para a raia pela altura do quadro (`.kanban-board`).
- Rota dinâmica (`app/kanban/[id]/page.tsx`): a página é `async` de servidor, faz `const { id } = await params` e entrega o id a um componente cliente. Com `use(params)` na própria página cliente, o Next recarrega a página inteira ao clicar num link para ela (perde o estado).
- Redirecionamento que depende da API (`/kanban` leva ao primeiro projeto) é feito no cliente, com `router.replace` depois que a consulta chega: o servidor do Next não enxerga a API no build, e enquanto espera mostra o carregando da tela de destino.
- Lista de itens em outra área da tela (a lista de projetos na barra lateral) que muda a página: o foco pedido ao destino (título, campo) fica numa variável de módulo e é cumprido quando o destino monta, não no clique.
- Sessão (TESTE-20): `apps/web/src/proxy.ts` (o nome que o Next 16 dá ao middleware; confira em `node_modules/next/dist/docs/`) manda sem cookie para `/entrar` e, com cookie, tira a pessoa de `/entrar` e `/cadastro`. É só conveniência: quem garante o acesso é a API.
- 401 de qualquer chamada leva a `/entrar` num ponto só: `apiFetch` (`lib/api-fetch.ts`). Domínio não chama `fetch` direto (`estrutura.test.ts` confere).
- Modo leitura (TESTE-21): controle de escrita novo lê `useModoLeitura()` (exportado por `domains/conta/index.ts`). Ele só lê o cache de `eu`, sem buscar; enquanto `eu` não respondeu, nada é travado (a API barra). O que cria ou mostra estado fica desabilitado (`--color-muted`, sem `opacity`); o que só age (⋯, lixeira, "Editar") some. Regra e motivo no `DESIGN.md`.
- 402 de escrita: `apiFetch` entrega a mensagem do servidor a quem pediu e avisa `aoReceber402` (`lib/api-fetch.ts`); quem escreveu desfaz a mudança otimista. O aviso do modo leitura (`domains/conta/aviso-de-leitura.tsx`) relê `eu` nesse aviso.
- Teste de componente em leitura usa `renderEmLeitura` (`apps/web/src/test-utils.tsx`), que semeia a conta no cache.
- A divisão do CSS (global, componente, domínio) e a ordem dos imports estão no `AGENTS.md`. Confira a cascata no `next build`: em `next dev` a ordem pode diferir.

## Referências e exemplo

- Página: `apps/web/src/app/page.tsx`
- Componente e hook: `apps/web/src/domains/todos/todos-panel.tsx`, `apps/web/src/domains/todos/dados/use-todos.ts`
- Integração de API: `apps/web/src/domains/health/use-api-health.ts`
- Rewrite: `apps/web/next.config.ts`

`TodosPanel` mantém o texto digitado e delega criação a `useTodos`; o hook chama `/api/todos`, atualiza a lista e devolve erros para a UI.

## Evite

- Fazer chamadas de API durante renderização.
- Duplicar tipos de domínio ou embutir a porta da API em URLs usadas pelo navegador.
- Limpar o formulário em falha ou esconder mensagens de erro.
- Ignorar corridas entre carregamento inicial e escrita; mantenha a reconciliação por ID quando aplicável.
