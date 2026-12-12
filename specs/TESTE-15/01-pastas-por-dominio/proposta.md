# Pastas por domínio: `features/` vira `domains/`

Card: TESTE-15
Base: 9df0987be85f2dcf681e4b234494238a62a57773
Tipo: refatoração
Aprovação visual: não

## Contexto

Hoje `apps/web/src/features/todos/` tem 56 arquivos soltos (31 de código e 25 de teste; o card diz 57) e `features/health/` mais 3. O Kanban vai ser um segundo domínio num layout com cabeçalho e barra lateral: ele precisa de uma pasta por domínio, de um lugar para o que é de todos (`components/`, `lib/`) e de uma fronteira que o teste proteja. Esta é a primeira de 3 specs, na ordem de dependência: as pastas vêm antes (02 e 03 mexem em arquivos que já precisam estar no lugar final).

Divisão do card em 3 specs (cada uma `refatoração`, uma camada): 01 estrutura de pastas, 02 quebra de arquivos grandes (dados), 03 CSS. O CSS fica por último porque o `todos.css` só pode ser montado quando os componentes que ele estiliza já estão no lugar, e a ordem das regras (cascata sem camada) é o maior risco do card.

## O que muda

- `git mv` de cada arquivo para `apps/web/src/domains/todos/<assunto>/` (mapa completo no `tarefas.md`); `features/health/` vai para `domains/health/`; `features/` deixa de existir.
- `domains/todos/index.ts` exporta só o que o resto do app usa (`TodosPanel`, `FilterProvider`); `app/page.tsx` e `app/providers.tsx` importam só de `domains/<d>/index.ts`.
- `menu-button.tsx` vai para `components/` (serve a qualquer domínio). As funções de data (`localDate`, `shiftDate`, `weekRange`, `daysInMonth`, `monthRange`, `shiftMonth`, `weekdayOf`, hoje em `filter-store.tsx`) e `MONTH_NAMES`/`formatPlannedDate` vão para `lib/dates.ts`; o resto de `todo-utils.ts` fica em `domains/todos/lib/`.
- Testes de um arquivo ficam ao lado dele (`linkify`, `filter-store`); os que montam o painel inteiro vão para `domains/todos/tests/`.
- `estrutura.test.ts` passa a `domains/estrutura.test.ts`, lendo `domains/todos/` recursivamente, com os mesmos limites; ganha a conferência da fronteira.
- Convenção registrada em `AGENTS.md` (seção Estrutura), na skill `web-next`, e caminhos antigos corrigidos em `DESIGN.md` e nas skills `acessibilidade`, `contratos-typescript`, `testes`.
- Imports: dentro do domínio, relativos (como hoje); para fora do domínio (`components/`, `lib/`, `app/`, outro domínio), alias `@/` (já existe no `tsconfig` e no Vitest).

## Fora do escopo

- Dividir `use-todos.ts`, `use-todo-drag.ts`, `todos-panel.tsx` (spec 02); mexer em CSS (spec 03).
- Layout com cabeçalho e barra lateral, Kanban, rotas novas, API, qualquer mudança visual ou de comportamento.

## Critérios de aceite

- **CA-1** Dado o código movido, quando se roda o Vitest do web, então os 25 arquivos de teste existentes passam com os mesmos nomes e as mesmas expectativas (só imports e caminhos mudam).
- **CA-2** Dado o build novo, quando se roda o Playwright, então `acessibilidade`, `alvos-de-toque`, `jornada-agenda`, `jornada-tarefas`, `layout-formularios` e `pagina-inicial` passam sem mudança.
- **CA-3** Dado `domains/todos/`, quando o teste mede os arquivos, então o painel tem até 300 linhas, `todo-details.tsx` até 150 e os demais (menos o hook de arrasto e `use-todos.ts`) até 250, sobre todas as subpastas (existente `CA-3: o painel e os detalhes são orquestradores pequenos…`, só o caminho/glob muda).
- **CA-4** Dado `domains/todos/`, quando o teste lê os imports, então nenhum componente ou hook importa o painel e a ficha continua usando o que `use-todo-drag.ts` exporta (existente `CA-4: nenhum componente ou hook importa o painel…`, só caminho muda).
- **CA-5** Dado o app, quando o teste lê `src/app/`, então `app/` importa de domínios só por `domains/<d>/index.ts` (acréscimo).
- **CA-6** Dado um arquivo de `components/`, `lib/`, `app/` ou de outro domínio, quando importa de dentro de `domains/<d>/` sem ser pelo `index.ts`, então o teste de fronteira falha; e `components/` e `lib/` nunca importam de `domains/` (acréscimo). Provado também com a função de checagem sobre entradas de exemplo (uma violação por regra).

## Conferência no diff (não é critério)

- `features/` não existe mais e nenhum arquivo guarda o caminho antigo (`git grep "features/"` fora de `specs/`): o revisor confere no diff.

## Decisões do desenvolvedor

- Pastas por assunto, `index.ts` como ponto de entrada, `menu-button` em `components/`, datas em `lib/`, testes ao lado ou em `tests/`, convenção no `AGENTS.md` e na skill `web-next` (card).
- Respostas às perguntas: `health` em `domains/health/` com `index.ts`; regra de importação provada em `estrutura.test.ts` ampliado com a fronteira; imports relativos dentro do domínio e `@/` para fora; `use-todo-drag.ts` e `todos-panel.tsx` não se dividem; CSS do menu fica no `todos.css`; `estrutura.test.ts` vira `domains/estrutura.test.ts` cobrindo todos os domínios.

## Decisões tomadas sem consulta

- `todo-art.tsx` fica em `tarefa/` (usado por `agenda/` e `busca/`); `use-todo-motion.ts` em `tarefa/` (anima a linha).
- `README`/prosa de pasta não é criada; a convenção fica no `AGENTS.md`.
- `estrutura.test.ts` ajustado ao mudar de pasta: lê `domains/todos/` recursivamente por nome de arquivo (e falha se achar zero), com os mesmos limites 300/150/250; a regra "nenhum componente importa o painel" ignora o `index.ts` (que exporta o painel por desenho) e o regex casa o caminho `…/todos-panel`; o import do chip de arrasto continua `./use-todo-drag` (mesma pasta `arrastar/`).
- `app/css.test.ts`: só os caminhos de `DRAG_HOOKS`; `todos-race.test.tsx` & cia. só trocam imports (`@/test-utils`, `@/lib/dates`, relativos no domínio).
- Teste de fronteira (CA-5, CA-6) acrescenta 3 testes em `domains/estrutura.test.ts`; `estrutura.test.ts` não varre a si mesmo (contém imports de exemplo em texto).
