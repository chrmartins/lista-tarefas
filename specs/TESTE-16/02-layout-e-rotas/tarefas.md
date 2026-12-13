## Mapa
- Tocar: `apps/web/src/app/layout.tsx`, `app/page.tsx` (redireciona), `app/tarefas/page.tsx` e `app/kanban/page.tsx` (novos), `app/app-shell.tsx` (novo), `app/app-shell.test.tsx` (novo), `app/globals.css` (regras do layout; mantém o `[data-status]`), `domains/health/api-status.test.tsx` (o teste de `HomePage` passa a ser do `AppShell`), `domains/estrutura.test.ts` (só se a fronteira pedir), `package.json` da raiz (`test:qa`), `DESIGN.md`, `AGENTS.md`.
- Exemplo: `components/menu-button.tsx` (Esc, toque fora e foco de volta ao botão); `domains/todos/tarefa/todo-discard-prompt.tsx` (padrão de foco). Docs do Next em `apps/web/node_modules/next/dist/docs/01-app/` (`03-layouts-and-pages.md`, `04-linking-and-navigating.md`, `03-api-reference/04-functions/redirect.md` e `use-pathname.md`) — ler antes de codar.
- Testes atuais: `domains/health/api-status.test.tsx`; e2e: `pagina-inicial.spec.ts` (`goto('/')` e `heading 'Lista de tarefas'`), `acessibilidade.spec.ts` (usa `h1` e medidas do `.hero`/cartão; confira se mede `.page-shell`), `layout-formularios.spec.ts`, `alvos-de-toque.spec.ts`.
- `app/` importa de domínio só pelo `index.ts` (`@/domains/todos`, `@/domains/health`): conferido por `domains/estrutura.test.ts`.
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Rotas

- [x] 1.1 `app/tarefas/page.tsx` com `TodosPanel includeOverdue`; `app/kanban/page.tsx` com `h2` "Kanban" e o texto reservado; `app/page.tsx` com `redirect('/tarefas')`
- [x] 1.2 Teste do CA-1: `jornada-kanban.spec.ts`, passo "abre a raiz e cai em /tarefas" — falhou sem a mudança

## 2. Layout

- [x] 2.1 `app/app-shell.tsx` (client): cabeçalho (`h1` + `ApiStatus`), `nav` com os dois links (`next/link`), área central; `layout.tsx` o usa dentro do `Providers`
- [x] 2.2 Estilos do layout no `globals.css` (cabeçalho, barra, área central; substituem `.page-shell`/`.hero`; recuo do cabeçalho igual ao do cartão; ordem do HTML = ordem visual; alvos de toque e `:hover` só em `hover: hover`)
- [x] 2.3 Teste do CA-3: teste de componente do `AppShell` (`app/app-shell.test.tsx`) com `fetch` simulado: `h1` e "API: ok"; remover de `api-status.test.tsx` o teste de `HomePage` — falhou sem a mudança
- [x] 2.4 Teste do CA-4: componente do `AppShell` com `usePathname` simulado em `/tarefas` e `/kanban`: só o link da página tem `aria-current="page"` — falhou sem a mudança
- [x] 2.5 Teste do CA-2: `jornada-kanban.spec.ts`, passo "vai a /kanban pelo menu lateral e a /tarefas de volta" (título da página e a mesma barra) — falhou sem a mudança
- [x] 2.6 Teste do CA-5: no mesmo passo, o item marcado muda e, ao recarregar, o endereço e a marca se mantêm; a navegação não recarrega a página (um marcador em `window` sobrevive) — falhou sem a mudança

## 3. Gaveta

- [x] 3.1 Gaveta no celular: botão "Abrir menu" no cabeçalho (`aria-expanded`, `aria-controls`), fundo escurecido, `inert` quando fechada, foco entra ao abrir, Esc e toque fora fecham devolvendo o foco ao botão, escolher item fecha
- [x] 3.2 Teste do CA-6: `layout-navegacao.spec.ts`, 1280 px: barra visível, sem "Abrir menu" — falhou sem a mudança
- [x] 3.3 Teste do CA-7: `layout-navegacao.spec.ts`, 375 px: barra fora da tela, botão com `aria-expanded="false"`, abrir mostra a gaveta e o foco entra nela — falhou sem a mudança
- [x] 3.4 Teste do CA-8: `layout-navegacao.spec.ts`, 375 px: Esc fecha e o foco volta ao botão; em outro teste, toque no fundo fecha e o foco volta — falhou sem a mudança (cada um dos dois caminhos)
- [x] 3.5 Teste do CA-9: `layout-navegacao.spec.ts`, 375 px: escolher "Kanban" na gaveta fecha e abre `/kanban` — falhou sem a mudança
- [x] 3.6 Teste do CA-10: `layout-navegacao.spec.ts`, 375 px: com a gaveta fechada, `Tab` repetido nunca foca um link da barra — falhou sem a mudança

## 4. Agenda intacta e documentação

- [x] 4.1 Teste do CA-11: rodar o Vitest do web e os e2e existentes; mudar só caminho e preparo (registrar cada mudança em "Decisões tomadas sem consulta") — suíte antiga reaproveitada — falhou sem a mudança (suíte antiga: 211 Vitest e 32 e2e passam; nenhum teste antigo mudou)
- [x] 4.2 `jornada-kanban.spec.ts` criado com `test.describe('Jornada: kanban')` e `test.step` por ação (CA-1, CA-2, CA-5); `test:qa` da raiz roda `jornada-agenda.spec.ts` e `jornada-kanban.spec.ts`
- [x] 4.3 `DESIGN.md`: regras do layout (cabeçalho, barra, gaveta, breakpoint, o que o `h1` e o `h2` são) com o motivo de cada; trocar a regra antiga do "cabeçalho usa o recuo do cartão"

## 5. Ajuste: barra lateral inteira, título alinhado e botão de ícone
- [x] 5.1 Teste do CA-13 em `apps/e2e` (`layout-navegacao.spec.ts`): a 1280 px, em `/tarefas` e em `/kanban`, altura da barra = altura da janela − altura do cabeçalho (≤ 1 px), também com pouco conteúdo e depois de rolar; `position: sticky`, fundo `var(--color-surface)`, raio 0. Ver falhar antes da correção — falhou sem a mudança (altura 86 contra 736 vista; sticky e raio não vistos um a um)
- [x] 5.2 Teste do CA-14: a 1280 px, `|x do título − x do texto do primeiro item| ≤ 1`. Ver falhar antes da correção — falhou sem a mudança (46 contra 19)
- [x] 5.3 Teste do CA-15 em `alvos-de-toque.spec.ts`: a 375 e a 320 px o botão `getByRole('button', { name: 'Abrir menu' })` mede ≥ 44x44, sem texto visível além do ícone, e o título começa logo depois dele — falhou sem a mudança (altura 35 contra 44)
- [x] 5.4 Corrigir a barra lateral (sticky, altura, fundo, sem raio), o alinhamento do título e o botão (ícone lucide `Menu`, `aria-label`, 44x44); os testes que usam `getByRole('button', { name: 'Abrir menu' })` seguem valendo
- [x] 5.5 Atualizar `DESIGN.md` (regras do layout) e a decisão sobre o recuo do cabeçalho; rodar lint, tipos, Vitest do web e e2e (`WEB_PORT=3100 API_PORT=3101`)

## 6. Ajuste: cabeçalho sticky e provas que faltavam
- [x] 6.1 Teste do CA-16 (`layout-navegacao.spec.ts`, 1280x450, `/tarefas` e `/kanban`): depois de rolar até o fim, cabeçalho com y = 0 e barra do fim do cabeçalho ao fim da janela, sem faixa vazia. Ver falhar antes da correção — falhou sem a mudança (cabeçalho em y = −2712 depois de rolar, nas duas rotas)
- [x] 6.2 Ver falhar, UMA POR VEZ, com mutação temporária e restauração conferida por `diff`: (a) `position: sticky` da barra (CA-13); (b) o raio da barra (CA-13); (c) a largura do botão "Abrir menu" ≥ 44 (CA-15); (d) a folga entre o botão e o título (CA-15). Se o teste ainda não mede algum deles, acrescente a asserção e veja-a falhar. Registrar cada resultado aqui — resultados (mutação temporária, restaurada e conferida com `diff`): (a) sticky: removido o `position: sticky` falhou em CA-13 ("a barra fica à vista ao rolar", y −1442); e, trocado por `position: fixed; top: 4.5rem`, falhou só em `expect(position).toBe('sticky')`; (b) raio: `border-radius: 12px` falhou em CA-13 (`raios` toEqual 0px); (c) largura 44→40px falhou em CA-15 (375 e 320: "largura" ≥ 44); (d) folga: `gap: 3rem` no cabeçalho do celular falhou em CA-15 (38,4 px contra ≤ 16). As quatro asserções já existiam
- [x] 6.3 Corrigir: cabeçalho sticky (`top: 0`, `var(--color-backdrop)`, z-index entre o conteúdo e a gaveta/fundo escurecido) e barra com `top: var(--app-header-h)`; conferir que a gaveta e o fundo escurecido ficam acima do cabeçalho no celular — gaveta (z-index 20) e fundo escurecido (10) acima do cabeçalho (5) pelo CSS; no celular a barra segue `position: fixed` com `inset-block: 0`; sem teste novo para essa ordem de camadas
- [x] 6.4 Atualizar `DESIGN.md` e a decisão sem consulta da faixa de 4,5rem; rodar lint, tipos, Vitest do web e e2e (`WEB_PORT=3100 API_PORT=3101`) — lint 0 avisos, tipos, Vitest web 211, e2e 39

## 7. Revisão 1
- [x] 7.1 Teste do CA-16: em `layout-navegacao.spec.ts`, a 375 px, com a gaveta aberta (e rolada a página), `document.elementFromPoint` no canto superior esquerdo (sobre o cabeçalho) cai dentro do `nav` "Principal" e, no ponto do cabeçalho à direita da gaveta, cai no fundo escurecido, não no cabeçalho; e, no desktop, rolado, um ponto sobre o cabeçalho cai no cabeçalho e não no conteúdo. Ver falhar com o `z-index` do cabeçalho acima do fundo (ex.: 15) antes de dar por feito — falhou sem a mudança
