# Descrição da tarefa na API e PATCH de edição

Card: TESTE-7
Base: c7bd991f07fe85f236bf8d58c0407617dd9244ca

## Contexto

O card TESTE-7 pede um painel de detalhes na linha da tarefa, com descrição livre e edição de título, data, importância e descrição. Antes da tela (specs 02 e 03), a API e os contratos precisam guardar a descrição e aceitar a edição completa. Hoje o PATCH só aceita `{ done }` ou `{ priority }` (uma chave por vez) e a `Todo` não tem descrição.

## O que muda

- `packages/contracts`: `Todo.description?: string`, `MAX_DESCRIPTION_LENGTH = 50000` e `descriptionSchema` (texto, `trim`, até 50.000 caracteres; vazio vira ausente), publicados em `index.ts`.
- `finalCreateTodoSchema` (e `createTodoSchema`) ganha `description` opcional; o POST aceita e guarda.
- `updateTodoSchema` passa a ser: `{ done }` sozinho (como hoje) **ou** um objeto estrito com `title`, `plannedDate`, `priority` e `description`, qualquer combinação, ao menos um campo, com as mesmas regras da criação.
- `TodosService.update` aplica a edição por inteiro ou nada (validação antes de mutar) e devolve a tarefa atualizada; `description` vazia ou só de espaços no PATCH remove o campo (a chave some do JSON).
- Mensagens 400: corpo sem nenhuma chave de edição continua com `done é obrigatório e deve ser booleano` (testes atuais intactos); com chaves de edição, a mensagem é do campo (título: `INVALID_TITLE_MESSAGE`; `plannedDate`/`priority`: `plannedDate ou priority inválida`; descrição: `description deve ser texto de até 50.000 caracteres`; mistura de `done` com edição ou chave desconhecida: `corpo inválido`).

## Fora do escopo

- Tela (specs 02 e 03) e campo de descrição no formulário de criação.
- Persistência (a lista continua em memória).
- Sanitizar HTML: a descrição é guardada como texto puro e a tela monta os links na exibição.

## Critérios de aceite

- **CA-1** Dado o POST de tarefa, quando `description` vem preenchida, então a resposta e o GET trazem o texto aparado; quando vem vazia, só com espaços ou ausente, então a chave `description` não existe na tarefa; com 50.000 caracteres após o trim é aceita e com 50.001 é recusada com 400 sem consumir id nem criar tarefa; não texto (número, `null`, objeto) é 400
- **CA-2** Dada uma tarefa existente, quando o PATCH traz qualquer combinação não vazia de `title`, `plannedDate`, `priority` e `description`, então devolve 200 com a tarefa atualizada (id, `done` e `createdAt` intactos), o GET seguinte traz o mesmo, e cada campo segue as regras da criação (título aparado de 1 a 200, data de calendário válida, prioridade `alta|media|baixa`)
- **CA-3** Dada uma tarefa com descrição, quando o PATCH manda `description` vazia ou só de espaços, então a descrição é removida (a chave some do JSON e do GET); com texto, substitui a anterior
- **CA-4** Dado um PATCH inválido (corpo vazio, chave desconhecida, `done` misturado com campos de edição, título vazio ou com 201 caracteres, data inexistente, prioridade fora do conjunto, descrição com 50.001 caracteres ou não texto), quando a API responde, então devolve 400 com a mensagem do campo e **nenhuma** alteração é aplicada, mesmo que outros campos do mesmo corpo sejam válidos
- **CA-5** Dado o PATCH `{ done }`, quando enviado sozinho, então continua alternando a conclusão como hoje; a ordem de erros (id inválido, depois corpo inválido, depois id inexistente) e os testes atuais de PATCH seguem valendo sem mudar expectativas
- **CA-6** Dado o pacote de contratos, quando `descriptionSchema`, `MAX_DESCRIPTION_LENGTH` e o `updateTodoSchema` novo são usados, então aceitam e recusam exatamente os casos dos CA-1 a CA-4, e os tipos `Todo`, `UpdateTodoInput` e `CreateTodoInput` expõem `description?` (unitário, em `packages/contracts`)

## Decisões do desenvolvedor

- Ícone Detalhes sem descrição em `#8791A6` em vez do `#5E677A` do card: o `#5E677A` dá 2,31:1 sobre a linha (`#2B3042`), abaixo dos 3:1 exigidos para ícone; o `#8791A6` dá 4,13:1 na linha e 3,55:1 no hover (`#363A4B`), e continua mais apagado que o caramelo `#B99B7D` (5,0:1 na linha, 4,3:1 no hover). Vale para as specs 02 e 03.
- PATCH: `done` continua sozinho, como hoje; os campos de edição (`title`, `plannedDate`, `priority`, `description`) combinam livremente, com ao menos um; chave desconhecida é 400; `description` vazia ou só de espaços remove a descrição; mensagens de 400 específicas por campo (a do título é a da criação); o POST também aceita `description` opcional, sem campo no formulário de criação.
- Salvar com a data alterada: a tela segue a tarefa (abre o Dia na nova data com o painel aberto em leitura). Detalhado na spec 03.
- Aviso de descartar alterações: inline no painel, `role="alertdialog"`, sem `window.confirm`. Detalhado na spec 03.
- Divisão do card em três specs: 01 API e contratos, 02 painel de detalhes (leitura), 03 edição.

## Decisões tomadas sem consulta

- Mensagem para corpo sem chave de edição fica a atual (`done é obrigatório e deve ser booleano`) para não alterar `todos.e2e-spec.ts › CA-2: PATCH prioriza id inválido…`.
- A tarefa é montada e validada por inteiro antes de substituir no array (nada de mutação parcial).
- O `isTodo` da web não exige `description`; o campo extra passa sem mudar o GET atual (a web trata na spec 02).
