## Commit

refactor(web): pastas por domínio, use-todos em 4 arquivos e CSS por domínio (TESTE-15)

- features/todos vira domains/todos com subpastas por assunto; health vai para domains/health.
- use-todos.ts (530 linhas) vira 4 arquivos em domains/todos/dados/; globals.css fica com o compartilhado e o CSS do domínio vai para todos.css.
- Sem mudança de comportamento: as suítes existentes passam sem trocar expectativas.

## PR

Refatora o domínio de tarefas: pastas, arquivos grandes e CSS por domínio (TESTE-15)

## O que muda
- `features/todos` vira `domains/todos/` com subpastas por assunto (agenda, tarefa, criar, busca, arrastar, aviso, dados, estado, lib, tests); `index.ts` é a entrada para o `app/`.
- `use-todos.ts` (530 linhas) vira 4 arquivos em `domains/todos/dados/` (API, cache, ações e hook).
- `globals.css` (2.334 linhas) fica com 195 de tokens, base e compartilhado; o CSS do domínio vai para `domains/todos/todos.css`, sem reescrever regra.
- `domains/estrutura.test.ts` passa a checar limites de tamanho e a fronteira entre domínios.

## Provas
- Web 207 testes, e2e 25 (com `WEB_PORT=3100 API_PORT=3101`), lint sem avisos. Evidências em `specs/TESTE-15/<spec>/evidencias.md`, três specs aprovadas.
- Comparação com a base 9df0987: 0 diferenças de tamanho, posição e estilo em mouse 1280 e toque 375/320; e 0 diferenças no CSS gerado (3056 declarações iguais, com as alternativas `@supports` de `color-mix`).
- Não medido: "nova tarefa preenchida"; o botão Excluir do painel não existe.

## Conferir na tela
- CA-6 da spec 03 (visual): Dia, Semana, Mês, menus, Detalhes, edição e arrasto em 1280 e 375/320 px, no localhost.

## Antes de subir
- Sem migração, variável de ambiente nem dependência nova.
- Todo CSS de domínio começa com `@reference "tailwindcss/theme.css";` (o `css.test.ts` confere); sem isso o Tailwind não o processa e as alternativas `@supports` somem.
- A ordem do CSS importa: `layout.tsx` mantém `./globals.css` antes de `./providers`.

## Decisões
- `use-todo-drag.ts` e `todos-panel.tsx` não foram divididos (decisão do desenvolvedor).
- `app/` não importa o CSS do domínio; o `index.ts` do domínio importa o seu `todos.css`.

## Para depois
- CSS compartilhado em `domains/todos/todos.css` (`.menu*`, `.icon-button`, `.add-button`, `.empty-*`, `.skeleton-row`, `.loading-*`, `.load-error`, `.update-error`, `.view-switch`, override de `[data-status]`): sobe para `components/` ou global ao fazer o Kanban.
- `apps/e2e/tests/jornada-tarefas.spec.ts` usa `.last()` para achar a tarefa criada (linhas 37 e 50).
- `apps/e2e/tests/acessibilidade.spec.ts` mede estilo computado e animação em e2e.
