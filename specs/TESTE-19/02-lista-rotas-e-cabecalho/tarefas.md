## Mapa
- Tocar: `apps/api/src/kanban/*` (remover a transição), `apps/api/test/kanban*.e2e-spec.ts`; `apps/web/src/app/app-shell.tsx`, `app/kanban/page.tsx`, novo `app/kanban/[id]/page.tsx`, `app/globals.css` (estilo da lista, perto de `.app-nav-link`); em `apps/web/src/domains/kanban/`: `index.ts`, `dados/kanban-api.ts`, `dados/use-board.ts`, `dados/use-card-actions.ts`, `dados/use-lane-actions.ts`, `dados/use-card-move.ts`, `quadro/kanban-board.tsx`, `quadro/kanban-header.tsx`, nova pasta `projetos/` (`project-list.tsx`, `use-projects.ts`, `projeto-vazio.tsx`, `projeto-nao-encontrado.tsx`); `DESIGN.md`.
- Exemplo: `rename-lane.tsx`/`new-lane-form.tsx` para o padrão de formulário; `app-shell.tsx` para a gaveta (a lista vive dentro do `nav`); `use-board.ts` para consulta + otimismo; `domains/estrutura.test.ts` (regra de importação e limite de 250 linhas).
- Testes atuais que mudam só no preparo: `domains/kanban/tests/*.test.tsx` e os `*-api.ts` (montam `<KanbanBoard />`; passam a `boardId={1}` e a URL `/api/kanban/boards/1`), `app/app-shell.test.tsx` (`CA-1` lista só links de topo; mock de `fetch` ganha a lista), e2e `jornada-kanban`, `layout-kanban-*`, `acessibilidade`, `tema-claro`, `layout-navegacao`, `alvos-de-toque` (criam projeto pela API). `layout-navegacao` mede a ordem do Tab da barra lateral: ganha as paradas dos projetos.
- Skills: `web-next`, `acessibilidade`, `testes`; ler `DESIGN.md` e `apps/web/AGENTS.md` antes.
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/domains/kanban src/app src/domains/estrutura.test.ts`; `pnpm --filter @lista-tarefas/api exec vitest run test/kanban.e2e-spec.ts test/kanban-cartoes.e2e-spec.ts`; `WEB_PORT=3100 API_PORT=3101 pnpm test:e2e jornada-kanban`.

## 1. API sem a rota de transição
- [x] 1.1 Remover `GET /api/kanban` e `POST /api/kanban/lanes` e a criação automática de quadro; mover os testes de `kanban.e2e-spec.ts` e `kanban-cartoes.e2e-spec.ts` para `/boards/:id` (criar o projeto no `beforeEach`), sem mudar expectativas.
- [x] 1.2 Rodar os testes da API do Kanban e do projeto.

## 2. Dados e rotas na web
- [x] 2.1 `kanban-api.ts`: `fetchBoard(boardId)`, `postLane(boardId, name)`, `fetchProjects`, `PROJECTS_LOAD_ERROR`; tipos de `KanbanProject`.
- [x] 2.2 `use-board.ts` e os hooks de escrita recebem `boardId` (chave `['kanban','board',id]`); depois de escrever cartão ou raia, invalidar `['kanban','projects']`.
- [x] 2.3 `use-projects.ts`: consulta da lista, ordem do servidor.
- [x] 2.4 `KanbanBoard` recebe `boardId`; `KanbanHeader` mostra o nome do projeto no `h2` e "Kanban" pequeno embaixo; carregando e erro mantêm o cabeçalho.
- [x] 2.5 `app/kanban/[id]/page.tsx` (cliente, `use(params)`): id inválido ou 404 do servidor vai a `ProjetoNaoEncontrado`; `app/kanban/page.tsx` redireciona ao primeiro ou mostra `ProjetoVazio`.
- [x] 2.6 Teste do CA-9: o `h2` é o nome, "Kanban" aparece embaixo e só as raias e cartões do projeto (adaptar `quadro-estados.test.tsx`; carregando e erro continuam). — falhou sem a mudança
- [x] 2.7 Teste do CA-10: nova raia vai para `/boards/<id>/lanes`, "Mover para" e "Mover todos para" só listam raias do projeto, a contagem da lista é invalidada depois de criar e apagar cartão (adaptar `quadro-barra.test.tsx`, `mover-cartao-menu.test.tsx`, `raias-editar.test.tsx` e conferir o fetch da lista). — falhou sem a mudança
- [x] 2.8 Teste do CA-6: `/kanban` com projetos chama `router.replace('/kanban/<primeiro>')` (mock de `next/navigation`), sem projetos não redireciona. — falhou sem a mudança
- [x] 2.9 Teste do CA-7: sem projetos mostra os dois textos e nenhum botão "Nova raia"/"Novo cartão". — falhou sem a mudança
- [x] 2.10 Teste do CA-8: `/kanban/999` (404) e `/kanban/abc` mostram "Projeto não encontrado" com o link ao primeiro projeto; sem projetos o link vai a `/kanban`. — falhou sem a mudança

## 3. Lista na barra lateral
- [x] 3.1 `projetos/project-list.tsx` (links com nome, contagem e `title`; "+ Novo projeto" só botão por ora; aviso com "Tentar de novo" se a lista falhar) e export pelo `index.ts`.
- [x] 3.2 `app-shell.tsx`: renderizar `ProjectList` embaixo de "Kanban", `aria-current` do projeto pelo `pathname`, "Kanban" ativo em `/kanban*`, escolher projeto na gaveta fecha e devolve o foco ao botão do menu.
- [x] 3.3 Estilo da lista conforme o protótipo (recuo, selecionado, contagem muted, reticências numa linha, alvo de 44 px no toque) no `globals.css`/CSS do domínio, seguindo a regra de importação e a ordem de CSS do `AGENTS.md`.
- [x] 3.4 Teste do CA-1: três projetos viram três links na ordem, com nome e contagem, e o botão "Novo projeto" no fim (`app-shell.test.tsx` ou teste da lista). — falhou sem a mudança
- [x] 3.5 Teste do CA-2: em `/kanban/2` só o projeto 2 e "Kanban" têm `aria-current="page"`; adaptar `CA-4` e `CA-1` antigos do `app-shell.test.tsx` (links de topo). — falhou sem a mudança
- [x] 3.6 Teste do CA-3: a lista aparece em `/tarefas`, `/kanban/1` e `/mural`; com a lista falhando mostra o aviso e "Tentar de novo" traz os projetos. — falhou sem a mudança
- [x] 3.7 Teste do CA-4: nome de 50 letras tem `title` e nome acessível completos. — falhou sem a mudança
- [x] 3.8 Teste do CA-5 (e2e, 375 px, na jornada ou em teste curto de layout): abre a gaveta, escolhe o projeto, a URL muda, a gaveta fecha e o foco volta ao botão do menu. — falhou sem a mudança
- [x] 3.9 `estrutura.test.ts` continua verde (importação só pelo `index.ts`, 250 linhas); adaptar `layout-navegacao.spec.ts` à ordem do Tab com a lista.

## 4. Jornada e DESIGN.md
- [x] 4.1 Helper `apps/e2e/tests/projetos.ts` (criar projeto e cartão pela API com nome único) e adaptar os e2e do Kanban listados no Mapa para abrir `/kanban/<id>`.
- [x] 4.2 Jornada e2e (`jornada-kanban.spec.ts`, passos novos): dois projetos com cartões criados pela API; troca pela barra lateral e cada quadro mostra os próprios cartões; recarregar mantém o projeto (CA-6, CA-9, CA-11).
- [x] 4.3 A recarga do CA-6/CA-11 está provada na jornada (4.2); a jornada passou com `--repeat-each=2`.
- [x] 4.4 `DESIGN.md`: regras da lista de projetos (recuada, contagem, `aria-current`, gaveta), rotas e cabeçalho (nome + "Kanban" pequeno), cada uma com o porquê.

## 5. Revisão 1
- [x] 5.1 Teste do CA-8: em `projetos-quadro.test.tsx` › "CA-8: sem nenhum projeto o link volta a /kanban", esperar a lista terminar de carregar antes de conferir o link (por exemplo `waitFor` até o `fetch` de `/api/kanban/boards` ter sido chamado e a resposta aplicada, ou um estado que só existe depois), para o teste distinguir "lista vazia" de "lista ainda carregando"; hoje o link `/kanban` já existe durante o carregamento e o teste passa sem esperar a resposta. Ver o teste falhar se o componente apontasse a outro destino com a lista vazia. — falhou sem a mudança
- [x] 5.2 Jornada (passo "troca de projeto pela barra lateral…", CA-11): depois de voltar a `projeto.name`, esperar o quadro dele carregar (a região "A fazer" visível) antes do `toHaveCount(0)` do cartão do outro projeto; hoje a contagem zero é verdadeira também enquanto o quadro ainda carrega e não prova que o quadro de "Reforma" não mostra cartões de "Viagem". Ver falhar quando o quadro mostra os cartões do projeto errado. — falhou sem a mudança

## 6. Revisão 2
- [x] 6.1 Teste do CA-8: em `projetos-quadro.test.tsx` › "CA-8: sem nenhum projeto o link volta a /kanban", trocar o `setTimeout` de 20 ms por uma espera pelo fim real do carregamento (por exemplo, o `servidor` devolve uma `Response` cujo `json()` resolve uma promessa do teste, e o teste espera essa promessa dentro de `act` antes de conferir o link). Ver o teste falhar se, com a lista vazia, o link apontasse a outro destino. — falhou sem a mudança

## 7. Ajuste: alinhar "Tentar de novo" ao texto do erro (feito pelo desenvolvedor, já no código)
- [x] 7.1 `.project-list-retry` com `padding-inline: 0.75rem` e `margin-inline-start: calc(-0.75rem - 1px)` em `apps/web/src/domains/kanban/kanban.css`; só aparência (sem teste novo)
