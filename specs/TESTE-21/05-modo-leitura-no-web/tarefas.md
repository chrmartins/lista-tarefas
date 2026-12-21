## Mapa
- Tocar: `lib/api-fetch.ts`; `domains/conta/` (hook, aviso, `index.ts`); `app/app-shell.tsx`; todos (`criar/new-todo-form`, `tarefa/todo-item`, `tarefa/todo-details-read`); mural (`quadro/mural-board`, `recado/note-card`, `note-editor`); kanban (`quadro/kanban-toolbar`, `lane`, `cartao/card-item`, `card-dialog`, `projetos/{project-list,projeto-cabecalho,projeto-vazio}`).
- Cuidado: `todos-panel.tsx` está com 296 de 300 linhas (`estrutura.test.ts`): chame o hook nos filhos.
- Exemplo: 401 em `lib/api-fetch.ts`; desabilitado em `kanban-toolbar.tsx`; reversão em `use-card-actions.ts` e `use-note-actions.ts`.
- Testes atuais: `domains/{todos,mural,kanban}/tests/`; `apps/e2e/tests/layout-navegacao.spec.ts`, `acessibilidade.spec.ts`.
- E2E: conta vencida por um ajudante `vencerGratis(url, email)` em `apps/api/scripts/test-db.mjs` (+ `.d.mts`), que escreve só no banco `_e2e`; não há rota de teste na API.
- Focados: `pnpm --filter @lista-tarefas/web test`; `POSTGRES_PORT=5433 WEB_PORT=3100 API_PORT=3101 pnpm test:e2e assinatura` (compilar numa cópia).

## Expectativas atuais que mudam
- Nenhuma mudou: sem `eu` em `leitura` nada é travado, e a conta comum dos testes (API e e2e) segue no grátis.
- Só a jornada e o `layout-assinatura.spec.ts` criam conta vencida (cadastram a própria e a vencem com `vencerGratis`).
- Só preparo: `app-shell.test.tsx` já dizia que em `leitura` "não há aviso" de pagamento pendente; segue verdadeiro (o aviso novo tem outro texto, provado em `app-shell-leitura.test.tsx`). Na jornada, o passo do menu "CA-3" agora abre o menu antes de clicar (a página é recarregada no passo novo).

## 1. Base
- [x] 1.1 402 no `api-fetch` e releitura de `eu`
- [x] 1.2 `useModoLeitura` e o aviso no `app-shell`
- [x] 1.3 Teste do CA-1: aviso, os dois textos, o botão e as situações sem aviso — falhou sem a mudança

## 2. Domínios
- [x] 2.1 Tarefas em modo leitura
- [x] 2.2 Teste do CA-2: controles de Tarefas — falhou sem a mudança
- [x] 2.3 Mural em modo leitura
- [x] 2.4 Teste do CA-3: controles e leitura do recado — falhou sem a mudança
- [x] 2.5 Kanban em modo leitura
- [x] 2.6 Teste do CA-4: controles e cartão só leitura — falhou sem a mudança
- [x] 2.7 Teste do CA-5: 402 desfaz em cada domínio e o aviso aparece — falhou sem a mudança (só a parte do aviso e da releitura de `eu`; as recusas por domínio já passavam, pois os domínios já mostravam a mensagem 4xx do servidor)
- [x] 2.8 Teste do CA-6: volta do acesso — falhou sem a mudança

## 3. Tela e regras
- [x] 3.1 Jornada e2e: em `jornada-assinatura.spec.ts`, a conta vencida vê o aviso, não cria tarefa, vê as que tinha, "Assinar" leva ao falso e, confirmado o evento, volta a criar (CA-1, CA-2, CA-6) — falhou sem a mudança
- [x] 3.2 Teste do CA-7: `layout-assinatura.spec.ts` a 375 px — falhou sem a mudança
- [x] 3.3 `DESIGN.md`: aviso e modo leitura, cada regra com o porquê
