---
name: testes
description: Orienta a criação e execução de testes Vitest, HTTP e Playwright neste monorepo. Use ao cobrir comportamento de API, UI ou fluxos completos.
---

# Testes

1. Para regra isolada da API, adicione `*.spec.ts` ao lado do código em `apps/api/src/`.
2. Para contrato HTTP da API, adicione `*.e2e-spec.ts` em `apps/api/test/`; crie uma aplicação Nest por teste e feche-a em `afterEach`.
3. Para componentes/hooks web, coloque `*.test.tsx` junto à feature e use Vitest + Testing Library. Verifique comportamento visível e acessível. Para checkbox controlado que só atualiza após resposta assíncrona, use `click()` e aguarde o estado esperado com `waitFor`/`toBeChecked()`; `check()` espera uma mudança imediata.
4. Para jornadas reais do navegador, use `apps/e2e/tests/*.spec.ts`. Sincronize com eventos/respostas, não com sleeps.
5. Testes da API usam o banco `lista_tarefas_test` (o Playwright, `lista_tarefas_e2e`), com o Postgres no ar (`pnpm db:up`; porta ocupada: `POSTGRES_PORT`). O `globalSetup` migra o banco; esvazie a tabela no `beforeEach` com `resetTodos()` (`apps/api/test/support/db.ts`, `TRUNCATE ... RESTART IDENTITY`, id volta a 1). O Vitest da API roda com `fileParallelism: false` porque os arquivos dividem o banco. Teste de banco fora do ar usa `DATABASE_URL` apontando para porta sem banco; migrações, um banco temporário `*_test`.
6. Rode `pnpm test` da raiz para Vitest e Playwright. O Turbo compila dependências antes dos testes.
7. Rode os aceites com `pnpm test:acceptance`, `pnpm test:acceptance:api` ou `pnpm test:acceptance:e2e`. Não invoque Playwright diretamente: exige builds e servidores corretos.
8. Se as portas padrão do aceite Playwright estiverem ocupadas, escolha portas livres e rode, por exemplo, `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`. O `API_PORT` precisa estar definido também no comando Turbo, pois o rewrite do Next é incorporado ao build da web.

## Armadilhas do ambiente

- `pnpm test` também executa Playwright: se necessário, defina `WEB_PORT` e `API_PORT` livres no comando inteiro. Não dependa de ordem entre testes nem da API estar vazia no meio da execução (o banco e2e só é esvaziado no início); isole respostas ou use dados únicos.
- O setup web usa `notifyManager.setScheduler(queueMicrotask)` para que as notificações de TanStack Query não adicionem timers aos testes com relógio falso; mantenha esse ajuste no setup, não na aplicação.
- Com relógio falso (`vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })`), depois da ação faça `await act(async () => {})` antes de `vi.advanceTimersByTime`: o efeito que agenda o timer só roda depois do render, e sem isso o teste fica instável sob carga (ver `desfazer-exclusao.test.tsx`). Entre o avanço e a conferência, porém, não use `await`: avance dentro de um `act` síncrono (`act(() => { vi.advanceTimersByTime(ms); })`) e confira na hora. Um `await` ali deixa o relógio real andar e dispara o timer antes da hora, instável só na suíte inteira (ver `advance` em `busca-tarefas.test.tsx`, que cobre o limite de 300 ms com `advance(299)` e `advance(1)`).
- Para gerar telas, use `TELAS_DIR=<caminho absoluto> pnpm test:telas` com diretório novo: o gerador não sobrescreve arquivos. As capturas usam `fullPage`, então a altura do PNG pode exceder a do viewport; compare dimensões e conteúdo dos pares.
- `apps/e2e/playwright.config.ts` fixa `locale: 'pt-BR'`; controles nativos (como `input type="month"`) seguem o idioma do navegador, não o da página.
- Testing Library `getByRole` não aceita `exact` (só o Playwright): use regex como `/^Semana$/`. Com Playwright, `pnpm test:e2e <arquivo> --repeat-each=3` repassa argumentos; `pnpm test:acceptance:e2e` não. `pnpm test:telas --grep "mes-"` gera só os estados filtrados (sem `^`: o título inclui o arquivo); apague do diretório novo as imagens que não são da spec.
- A jornada única é `apps/e2e/tests/jornada-agenda.spec.ts`; execuções repetidas acumulam tarefas no banco e2e (esvaziado só no início de cada execução dos scripts), então localize itens (por exemplo o marcador "Atrasada desde") dentro do `listitem` da tarefa criada.
- Mock de `fetch` pendente não pode reutilizar o mesmo `Response` entre consultas: o corpo só lê uma vez.
- Teste de componente que conta chamadas de `fetch` deve envolver o mock em `withoutWeekStrip` (`apps/web/src/test-utils.tsx`): na visão Dia, a faixa de dias faz uma GET extra da semana, que sem o helper entra na contagem.
- Ao aguardar `page.once('close', ...)` em `Promise<void>`, use `() => resolve()`: o evento passa a página ao callback.
- O jsdom não aplica `maxLength` com `fireEvent.change`: o `onChange` também precisa cortar (como o `slice` do editor de descrição). Teste o corte pelo componente, com texto colado maior que o limite.
- Testes de componente localizam a tarefa por `getByText(título, { selector: 'li' })`: o título continua texto direto do `<li>`, e o nome acessível fica no checkbox.
- O web não tem `@testing-library/user-event`: teclado (Enter e Espaço em botão) só se prova no e2e.
- No Playwright, painéis são `getByRole('region', { name: '…' })` com o nome completo; o Card "Suas tarefas" também é `region`, então um nome genérico casa com ele.
- No Playwright, `getByRole(..., { name })` casa por substring: `getByRole('button', { name: 'Desfazer' })` também acha "Excluir Desfazer …". Use `exact: true` ou títulos que não contenham o texto do botão (ver `apps/e2e/tests/jornada-agenda.spec.ts`).
- jsdom não tem `showModal`/`close` do `<dialog>`: o polyfill mínimo está em `apps/web/vitest.setup.ts` (abre e fecha pelo atributo `open`). Foco preso e fundo `inert` só se provam no Playwright, porque o Tab sai para a interface do navegador, nunca para a página.
- jsdom não move o foco ao reordenar nós e um `MenuButton` já devolve o foco ao ⋯ ao fechar: "foco no ⋯ depois de mover" passa mesmo sem o código de foco do fluxo. Essa prova é do e2e.
- jsdom não tem layout: arrasto em teste de componente usa um espião de `getBoundingClientRect` que dá caixas às raias e aos itens (`apps/web/src/domains/kanban/tests/arrasto-api.ts`). O movimento otimista começa depois de um `await`: espere as microtarefas (`act` assíncrono) antes de conferir.
- Toque simulado por CDP (`page.context().newCDPSession(page)` + `Input.dispatchTouchEvent`, em `apps/e2e/tests/layout-navegacao.spec.ts`): ao assumir a rolagem o navegador manda `pointercancel`. Por isso o e2e de "andou mais de 6 px" não prova sozinho que o hook cancela o arrasto; essa prova é do teste de componente. O toque real em aparelho não foi medido.
- jsdom não tem `ResizeObserver`: uma medida de largura lida só por ele fica `null` nos testes. Leia a caixa na hora do gesto (`getBoundingClientRect` num helper como `domains/mural/lib/medidas.ts`) e simule essa caixa no teste (`muralDe800px()` em `domains/mural/tests/gestos-api.ts`).
- Em e2e de "cabe na janela", `scrollIntoViewIfNeeded` rola a página de lado se o elemento passa da borda direita, e a caixa medida depois parece caber: confira também `window.scrollX === 0` (`apps/e2e/tests/layout-mural.spec.ts`).
- `useRouter` de `next/navigation` lança fora do Next ("expected app router to be mounted"). `apps/web/vitest.setup.ts` já mocka o módulo com `push`/`replace`; o teste que confere `push` mocka de novo no próprio arquivo, com a função de navegação numa variável (ex.: `domains/kanban/tests/projetos-criar.test.tsx`).
- Foco no título depois de navegar: o cabeçalho remonta do carregando para o carregado. Espere o destino montar (`findBy`/`waitFor`) antes de conferir o foco, senão o teste lê o elemento velho.
- Asserção de URL com `\d+` prova que é um id, não qual: para provar o projeto, confira também o título ou o nome do item.
- Para contraste, foco e estados marcados em teste, siga a skill `acessibilidade`.
- Rota com sessão (TESTE-20): no teste HTTP, `iniciarComSessao(app)` (`apps/api/test/support/auth.ts`) entra no lugar de `app.init()`. Limpar contas é `TRUNCATE "Session", "User" … CASCADE` (`scripts/test-db.mjs`): as tarefas apontam para a conta, e sem `CASCADE` o `TRUNCATE` falha.
- E2E que precisa de conta: importe `test` de `apps/e2e/tests/conta.ts`, que cria conta nova para o teste. Sem isso o proxy manda para `/entrar`.
- Formulário que foca campo com `setFocus` do react-hook-form: o foco vem num `setTimeout`, então espere com `waitFor` (`apps/web/src/domains/conta/formularios.test.tsx`).
- Ao provar um teste com uma versão quebrada do web, apague `apps/web/.next` e `.turbo` depois: o Turbo restaura o cache por cima e sobram CSS da versão quebrada, com falhas de e2e em telas sem relação.
- E2E que precisa de conta vencida (modo leitura): depois de criar a conta, chame `vencerGratis(testDatabaseUrl('e2e'), email)` (`apps/api/scripts/test-db.mjs`, só escreve nos bancos de teste) e só então `page.goto`, porque a situação é lida ao carregar. Contas de teste comuns continuam no grátis (`apps/e2e/tests/jornada-assinatura.spec.ts`).
- Data de hoje lida de `time[datetime]` no e2e: espere o atributo existir (`toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/)`), porque a data entra depois da hidratação. `getAttribute` não espera (`apps/e2e/tests/layout-formularios.spec.ts` já espera).
- Falso de terceiro no e2e: `apps/api/test/servidor-e2e.mjs` troca o gateway da Stripe por um falso sem estado. As assinaturas de cada cliente só aparecem depois de `POST /falso/assinaturas`; devolver sempre uma ativa faria o segundo checkout de qualquer teste dar 409.
- Pedidos simultâneos no supertest: o pedido só sai quando alguém o espera. Para dois pedidos ao mesmo tempo, passe cada um por `Promise.resolve(...)` dentro de `Promise.all`.

## Referências e exemplo

- Unitário da API: `apps/api/src/todos/todos.service.spec.ts`
- HTTP da API: `apps/api/test/todos.e2e-spec.ts`
- UI: `apps/web/src/domains/todos/tests/todos-panel.test.tsx`
- Corridas e submissão dupla: `apps/web/src/domains/todos/tests/todos-race.test.tsx`
- Navegador: `apps/e2e/tests/jornada-tarefas.spec.ts`, `apps/e2e/tests/jornada-agenda.spec.ts`
- Setup Playwright: `apps/e2e/playwright.config.ts`

Em `telas.spec.ts`, `page.route()` simula os estados e mantém o GET pendente para a captura de carregamento.

## Evite

- Compartilhar estado entre testes que precisam começar com a API vazia.
- Sleeps para sincronizar estado de UI ou rede.
- Testes de UI que dependem de estado privado do hook quando o resultado observável basta.
- Executar `playwright test` sem o build que os scripts raiz do Turbo providenciam.
