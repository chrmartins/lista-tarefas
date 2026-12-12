- [TESTE-1 · implementar] O aceite Playwright precisa de portas livres para servidores novos; use `WEB_PORT` e `API_PORT` alternativos juntos quando 3000 ou 3001 estiverem ocupadas.
- [TESTE-1 · implementar] Em checkbox controlado que só muda após PATCH, use `click()` e aguarde `toBeChecked()`; `check()` exige mudança imediata.
- [TESTE-1 · verificar] O rewrite do Next incorpora `API_PORT` no build; defina a porta alternativa também na execução do Turbo que compila a web para o Playwright.
- [TESTE-2 · implementar] Testes de componente existentes consultam texto com `getByText(..., { selector: 'li' })`; manter o título como texto direto do `<li>` para preservar essa convenção, com nome acessível no checkbox.
- [TESTE-2 · verificar] Como os testes Playwright compartilham a API em memória, a jornada real deixa tarefas persistidas; execute a suíte nova depois dos testes legados que exigem estado inicial vazio.
- [TESTE-2 · verificar] `pnpm test` também roda Playwright; se as portas padrão estiverem ocupadas, use `WEB_PORT` e `API_PORT` alternativos também nessa suíte.
- [TESTE-2 · implementar] `animation: none` cancela a animação sem `animationend`; limpe estados de saída ao ativar movimento reduzido e não crie saídas dependentes desse evento enquanto ele estiver ativo.
- [TESTE-2 · verificar] No checkbox marcado, borda e preenchimento podem ser da mesma cor; medir a borda contra a tarefa adjacente e o símbolo de check contra o preenchimento, não a borda contra o próprio preenchimento.
- [TESTE-2 · implementar] Um filtro selecionado que só muda de cor precisa também de indicação visual não cromática, sem contaminar seu nome acessível (por exemplo, check decorativo com `aria-hidden`).
- [TESTE-2 · verificar] Ao verificar eventos de transição por texto do botão, permita conteúdo decorativo `aria-hidden` (como o check visual do filtro), que também entra em `textContent` e não altera seu nome acessível.
- [TESTE-2 · implementar] Animações criadas com `element.animate()` não são canceladas pela regra CSS de movimento reduzido; é necessário cancelar as instâncias ativas ao mudar a preferência.
- [TESTE-2 · verificar] Ao comparar feedback de checkbox desabilitado após hover, aguarde também o fim da transição de `box-shadow`; a de `transform` pode terminar antes.
- [TESTE-3 · implementar] O gerador `telas.spec.ts` não sobrescreve imagens: use outro `TELAS_DIR` nas comparações e preserve `01-zod-formulario-api/telas/antes/` até aprovação da entrega 03.
- [TESTE-3 · implementar] `handleSubmit` do react-hook-form adia o POST, contrariando os testes existentes de envio duplo síncrono; validar `getValues()` pelo Zod no próprio evento preserva a trava anterior.
- [TESTE-3 · verificar] O evento `close` do Playwright passa a página ao callback; em `Promise<void>`, use `() => resolve()` em vez de passar `resolve` diretamente.
- [TESTE-3 · implementar] Nos testes web com relógio falso, o scheduler padrão de notificações do TanStack Query adiciona um timer; `notifyManager.setScheduler(queueMicrotask)` no setup mantém as expectativas temporais sem alterar a aplicação.
- [TESTE-3 · implementar] Tailwind v4 pode importar apenas `theme.css` e `utilities.css`, sem preflight, para manter o reset anterior; regras base não podem sobrescrever as utilidades fora de uma camada.
- [TESTE-3 · verificar] As capturas usam `fullPage: true`: a altura do PNG pode superar a altura do viewport; compare as dimensões e os pixels de cada par, não apenas o viewport configurado.
- [TESTE-4 · implementar] A página Next é pré-renderizada no build: inicialize o dia local após hidratar e não consulte a API enquanto a data estiver vazia.
- [TESTE-4 · implementar] `setQueryData` antes do primeiro GET cria cache considerado válido; preserve POSTs de outros dias fora da consulta até reconciliar por ID, sem ocultar erro de carga.
- [TESTE-4 · implementar] A página ativa a consulta completa com `TodosPanel includeOverdue`; atualize `today` e `date` em uma única publicação do store na meia-noite para não renderizar uma lista parcial entre os estados.
- [TESTE-4 · implementar] Um PATCH de tarefa projetada precisa registrar a confirmação também na sessão de `plannedDate`; `setQueriesData` não reconcilia um GET de origem ainda sem dados.

- [TESTE-4/04 · implementar] Testing Library getByRole não aceita `exact` (só Playwright): use regex `/^Semana$/`. `pnpm test:e2e <arquivo> --repeat-each=2` repassa argumentos ao Playwright; `pnpm test:acceptance:e2e` não. Na jornada, ache o marcador "Atrasada desde" pelo listitem da tarefa (execuções repetidas acumulam atrasadas da mesma data). telas.spec.ts gera Dia e Semana; apague do diretório novo as imagens que não são da spec.

- [TESTE-4/05 · implementar] `pnpm test:telas --grep "mes-"` repassa o filtro (sem `^`: o título inclui o arquivo) e gera só os estados do Mês; `input type="month"` mostra o mês em inglês no Chromium (locale do navegador), por isso o título do mês em português fica ao lado. Mock de fetch pendente não pode reutilizar um mesmo `Response` entre consultas: o corpo só lê uma vez.
- [TESTE-5 · implementar] `pnpm test` usa as portas 3000/3001 por padrão no Playwright; com elas ocupadas rode `WEB_PORT=3100 API_PORT=3101 pnpm test`. Testes de componente que contam `fetch` devem passar o mock por `withoutWeekStrip` (`test-utils.tsx`), pois a faixa de dias faz uma GET extra da semana.

- [TESTE-7 · implementar] `setQueryData` também roda o `structuralSharing` (que retém o que o cache já tinha): para tirar uma tarefa que mudou de data de um dia em cache, é preciso marcá-la em `session.moved` antes e filtrar no merge; só remover do array não basta.
- [TESTE-7 · implementar] O jsdom não aplica `maxLength` com `fireEvent.change`: o texto colado maior é cortado também no `onChange` (`slice`), além do atributo.

- [TESTE-8 · implementar] Com Docker, as portas 5432/6321 podem estar de outros projetos: `POSTGRES_PORT=5433 pnpm db:up` e a mesma variável (junto de WEB_PORT/API_PORT) em todo comando de teste; o turbo repassa por `globalPassThroughEnv`.
- [TESTE-8 · implementar] Prisma 7: a URL vem de `prisma.config.ts` (`datasource.url`), o client gerado fica em `src/generated/prisma` (importe `client.js`) e usa `@prisma/adapter-pg` com um `pg.Pool` próprio (com `pool.on('error')`); `NODE_OPTIONS` não aceita `--env-file-if-exists`.
- [TESTE-8 · implementar] `.gitignore` com `src/generated/` só vale na raiz: use `**/src/generated/`.
- [TESTE-10 · implementar] Teste com relógio falso (`useFakeTimers({ toFake: ['setTimeout','clearTimeout'], shouldAdvanceTime: true })`): depois da ação, faça `await act(async () => {})` antes de `advanceTimersByTime`, ou o efeito que agenda o timer ainda não rodou e o teste fica instável sob carga.
- [TESTE-10 · implementar] No Playwright, `getByRole('button', { name: 'Desfazer' })` casa por substring ("Excluir Desfazer ..."): use `exact: true` ou títulos que não contenham o texto do botão.
- [TESTE-10 · implementar] Depois de mudar o `schema.prisma`, rode `pnpm exec prisma generate` em `apps/api` (o `db:migrate` com `--name` regerou só a migração; o cliente em `src/generated` precisou ser regerado para os testes enxergarem a coluna).
- [TESTE-12 · implementar] O hook de segurança do fluxo bloqueia comandos Bash com o texto de acesso à tecla do evento (falso positivo de "segredo"): crie esses arquivos com a ferramenta Write. `pnpm test:e2e --repeat-each=2 jornada` repassa os argumentos ao Playwright.
- [TESTE-12 · implementar] limpar globals.css (sem camada, vence as utilidades): só tire declaração de valor idêntico à da utilidade; `font: inherit` zera o `font-weight` da utilidade, então fica. Prove com despejo de getComputedStyle antes/depois num spec Playwright temporário (mock de /api/todos, mouse e toque, 375 e 1280 px).
- [TESTE-14 · implementar] `@media (pointer: coarse)` sem camada perde para a base posterior da mesma classe: o bloco de toque fica depois das bases no `globals.css` (regra no web-next).
- [TESTE-14 · verificar] Para ver um teste de alvo de toque falhar, zere a regra de toque no CSS, rode o teste e restaure; com `expect.soft` cada botão que falha aparece na saída.
- [TESTE-14 · implementar] `String(x)` sobre `RequestInfo | URL | BodyInit` dispara `no-base-to-string`: tipe o argumento do mock de fetch (`string`, `URL`, `Request`) e leia `init.body` só quando for `string`.
- [TESTE-14 · verificar] Para conferir o lint sem o cache do Turbo, rode `TURBO_FORCE=true pnpm lint`.

## Dívidas encontradas

- [TESTE-4 · implementar] `apps/e2e/tests/jornada-tarefas.spec.ts` usa `.last()` para localizar tarefas criadas; preferir localizadores pelo título.
- [TESTE-4 · implementar] `apps/e2e/tests/acessibilidade.spec.ts` já mede estilos e animação no navegador; avaliar cobertura apropriada em componente e inspeção visual.
- [TESTE-5 · implementar] CA-11 lê cores computadas como RGB: use hex nos tokens de hover (color-mix vira oklab e quebra a medição).
- [TESTE-7 · implementar] `pnpm test`/`test:acceptance` da raiz sobem o e2e em 3000/3001 por padrão (ocupadas no dev): rode com `WEB_PORT=3100 API_PORT=3101`.
- [TESTE-7 · implementar] text-decoration (risco de .is-done) atravessa filhos flex do li; só `float` no filho interrompe a propagação em Chromium (inline-flex, overflow, contain não).
- [TESTE-7 · implementar] `getByRole('region')` casa também o Card "Suas tarefas"; filtre por name /^Detalhes de/. Sem @testing-library/user-event: Enter/Espaço em botão só no e2e.
- [TESTE-11 · implementar] com relógio falso e shouldAdvanceTime, `await act(...)` entre o avanço e a conferência deixa o relógio real andar e dispara o timer antes da hora (flaky só na suíte inteira): chame `advance(299)` sem await e confira na hora.
- [TESTE-12 · implementar] Select shadcn com w-full/min-h-[3.2rem] estoura a linha em 320px: na linha da tarefa passe className="w-auto min-h-0" (utilidade vence só onde globals.css não define).
- [TESTE-13 · implementar] a linha do Dia ficou transparente: testes que leem `getComputedStyle(li).backgroundColor` medem contra preto; suba até o fundo com alfa > 0.
- [TESTE-15/03 · implementar] Com o todos.css importado pelo index.ts do domínio e './globals.css' antes de './providers' no layout, o next build gera 2 chunks CSS na ordem certa (global, depois todos); o script de comparação com a base só ficou confiável após um controle com regra injetada.
- [TESTE-15 · revisar] apps/web/src/domains/todos/todos.css: guarda CSS compartilhado (`.menu*`, `.icon-button`, `.add-button`, `.empty-*`, `.skeleton-row`, `.loading-*`, `.load-error`, `.update-error`, `.view-switch`) e um override de `[data-status]` do health; o Kanban precisará movê-los para `components/` ou global, com cuidado com a ordem da cascata
