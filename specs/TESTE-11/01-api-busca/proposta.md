# API e contrato da busca de tarefas por texto

Card: TESTE-11
Base: 1020ee083b972047da9af192f2efeb4efda917e7

## Contexto

O card pede "poder buscar tarefas por texto". A tela só conhece um dia, uma semana ou um mês por vez; a busca precisa olhar todas as tarefas, de qualquer data. A busca roda no servidor, num endpoint próprio (`GET /api/todos/search`), com validação na API e teste HTTP; status e importância são parâmetros dela e filtram no servidor, para o total refletir o que foi filtrado. Esta primeira spec entrega o contrato compartilhado, a migração e o endpoint; a spec `02-busca-na-tela` entrega o campo e os resultados.

## O que muda

- **Contrato (`@lista-tarefas/contracts`, `todo.ts`, publicado por `index.ts`):**
  - `SEARCH_LIMIT = 50` e `MAX_SEARCH_LENGTH = 200`;
  - `todoStatusSchema = z.enum(['pendentes', 'concluidas'])` (o contrato ainda não tinha status; ausente = todas) e o tipo `TodoStatus`; a importância reaproveita o `todoPrioritySchema` (`alta`, `media`, `baixa`);
  - mensagens: `INVALID_SEARCH_MESSAGE = 'q deve ser um texto de 1 a 200 caracteres'`, `INVALID_STATUS_MESSAGE = 'status deve ser pendentes ou concluidas'`, `INVALID_PRIORITY_MESSAGE = 'priority deve ser alta, media ou baixa'`;
  - `todoSearchQuerySchema = { q, status?, priority? }` (`q` aparado, de 1 a 200 caracteres, sem NUL; parâmetros desconhecidos são ignorados) e `TodoSearchResponse = { items: Todo[]; total: number }` com `todoSearchResponseSchema`.
- **Migração nova** (`pnpm db:migrate`, nome `todo_search_unaccent`): `CREATE EXTENSION IF NOT EXISTS unaccent;` (o `postgres:16` do Docker já traz a extensão). `schema.prisma` não muda.
- **API: `GET /api/todos/search?q=&status=&priority=`** (`@Get('search')` declarado antes de qualquer rota com `:id`; `TodosService.search(query)`), que **sempre** responde `{ items, total }`:
  - procura no título e na descrição, ignorando maiúsculas/minúsculas e acentos (`unaccent(lower(...)) LIKE`, via `$queryRaw` parametrizado); o texto é literal (`\`, `%` e `_` são escapados);
  - só tarefas com `deletedAt` nulo (as excluídas não aparecem);
  - `status` (`pendentes` = `done` falso, `concluidas` = `done` verdadeiro) e `priority` são opcionais e combinam com `q` (E); `total` é o número de correspondências **já filtradas**; `items` traz no máximo 50, ordenados por **data planejada decrescente e, no empate, por `id` decrescente**;
  - a contagem e a página rodam na **mesma transação** do Prisma (`$transaction` com isolamento `RepeatableRead`), para `total` e `items` virem do mesmo instante, mesmo com exclusões concorrentes;
  - `q` ausente, vazio, só espaços, com mais de 200 caracteres ou repetido é 400 (`INVALID_SEARCH_MESSAGE`); `status` ou `priority` com valor fora da lista, vazio ou repetido é 400 (`INVALID_STATUS_MESSAGE` / `INVALID_PRIORITY_MESSAGE`, nessa ordem de verificação depois de `q`); parâmetros desconhecidos, inclusive `from` e `to`, são ignorados (como o `GET /api/todos` já ignora o que não conhece).
- **`GET /api/todos` não muda:** nem o formato (array), nem o tratamento de `from`/`to`, e `q` ali continua sem efeito.
- `.github/skills/api-nest/SKILL.md`: nota da busca (rota `search`, parâmetros, `{ items, total }`, `unaccent`, limite, transação).

## Fora do escopo

- Tela, campo e hook do web (spec `02`).
- Paginação além dos 50 primeiros, busca por prefixo/frase com operadores, relevância, destaque do trecho, índice trigram (tabela pequena).
- Intervalo de datas na busca e qualquer mudança em `GET /api/todos`, autenticação e permissões (o app não tem usuários).

## Critérios de aceite

- **CA-1** Dado tarefas ativas e uma excluída, quando `GET /api/todos/search?q=texto`, então responde 200 `{ items, total }` com as tarefas cujo título ou descrição contém o texto sem diferenciar maiúsculas/minúsculas nem acentos (`q=acao` acha "Ação", `q=AÇÃO` também), sem a excluída; e `GET /api/todos` (com ou sem `q`) continua respondendo o array de antes, e `PATCH`/`DELETE`/`restore` por id seguem funcionando
- **CA-2** Dado títulos com `%`, `_` e `\`, quando se busca por esses caracteres ou por texto com espaços nas pontas, então eles valem como texto literal (`q=100%` não casa "1000"; `q=a_b` não casa "axb") e o texto é aparado antes de comparar
- **CA-3** Dado tarefas pendentes e concluídas de importâncias diferentes que casam com o texto, quando se busca com `status=pendentes`, `status=concluidas`, `priority=alta` ou os dois juntos, então `items` traz só as que satisfazem tudo (E com `q`) e `total` conta só as filtradas; sem os parâmetros vêm todas
- **CA-4** Dado 53 tarefas que casam (algumas filtradas fora por `priority`), em datas diferentes e algumas na mesma data, quando se busca, então `items` tem 50, na ordem data planejada decrescente com desempate por `id` decrescente, e `total` é o número de correspondências depois dos filtros (53 sem filtro); com menos de 50, `total` é igual a `items.length`; sem correspondência, `{ items: [], total: 0 }`
- **CA-5** Dado entrada inválida, quando `GET /api/todos/search`, então `q` ausente, vazio, só espaços, com 201 caracteres ou repetido respondem 400 `q deve ser um texto de 1 a 200 caracteres`; `status` ou `priority` fora da lista, vazio ou repetido respondem 400 com a mensagem do parâmetro; 200 caracteres exatos respondem 200; `from`, `to` e parâmetros desconhecidos são ignorados; com o banco fora responde 503 `Banco de dados indisponível` (e 400 com `q` inválido)
- **CA-6** Dado um banco com as migrações anteriores e linhas existentes, quando a migração da extensão é aplicada, então as linhas continuam iguais, a extensão `unaccent` existe e `prisma migrate diff` entre as migrações e o `schema.prisma` não mostra diferença
- **CA-7** Dado o contrato compartilhado, quando os schemas validam entradas e respostas, então `todoSearchQuerySchema` apara `q`, recusa vazio, mais de 200 caracteres e NUL, aceita `status`/`priority` válidos ou ausentes, recusa os inválidos e ignora chaves desconhecidas; `todoSearchResponseSchema` aceita `{ items, total }` válido e recusa `total` negativo ou não inteiro e itens que não são `Todo`
- **CA-8** Dado a contagem e a página da busca, quando o service as executa, então as duas consultas rodam dentro de uma única `$transaction` com isolamento `RepeatableRead` (nenhuma fora dela), de modo que `total` e `items` vêm do mesmo instante

## Decisões do desenvolvedor

- Busca global (qualquer data), no servidor, **em endpoint próprio `GET /api/todos/search?q=`**, que sempre devolve `{ items, total }`; `GET /api/todos` fica exatamente como está.
- Procura no título e na descrição, sem diferenciar maiúsculas/minúsculas nem acentos; o texto é literal e aparado, de 1 a 200 caracteres.
- Status e importância são parâmetros da busca, validados em runtime (400 para valor inválido) e aplicados no servidor; o contrato compartilhado traz o schema da query.
- Limite de 50 resultados no servidor, os mais recentes; a API devolve também o total N de correspondências (já filtradas); formato da resposta no contrato compartilhado.
- Contagem e página na mesma `$transaction` do Prisma, para `total` e `items` serem consistentes.

## Decisões tomadas sem consulta

- **"Mais recentes":** data planejada decrescente e, no empate, `id` decrescente (o `id` é sequencial, então é a ordem de criação inversa e dá um desempate estável). Critério objetivo e testável; `createdAt` não serve porque o planejamento é por dia.
- **Valores de status:** `pendentes` e `concluidas` (minúsculas, sem acento, próprios para URL); o contrato não tinha status (só `Todas/Pendentes/Concluídas` como rótulos do web). Importância reaproveita `alta|media|baixa`. "Todas" é não enviar o parâmetro.
- **Parâmetros desconhecidos ignorados** (inclusive `from`/`to`): é o padrão do projeto, o `GET /api/todos` já ignora o que não conhece e a API não usa whitelist global.
- **Isolamento `RepeatableRead`:** no `READ COMMITTED` padrão, as duas consultas da mesma transação ainda poderiam enxergar instantes diferentes; só o `RepeatableRead` garante o mesmo instantâneo. Forma em array (`$transaction([count, page])`) com `isolationLevel`.
- **Prova do CA-8 no service** (`todos.service.spec.ts`, com o Prisma simulado: é o banco, fora do código provado): afirma a transação, o isolamento e que nenhuma consulta roda fora dela. Uma corrida real entre exclusão e busca não é determinística o bastante para teste.
- **Acentos com `unaccent`** (migração com `CREATE EXTENSION`) em vez de normalizar em JS: a comparação fica no banco e o `total` sai da mesma transação. Se `prisma migrate diff` acusar diferença por causa da extensão, o implementador para e registra a causa (não troca de estratégia sozinho).
- **`q` repetido** (`?q=a&q=b`, que o Express entrega como array) é 400 pelo mesmo schema; idem `status` e `priority` repetidos.
- **Ordem das mensagens de 400:** `q`, depois `status`, depois `priority` (a primeira inválida decide a mensagem).
- **Rota `search`** declarada no controller antes de qualquer rota com `:id`, para o Nest não tomar "search" por id.
