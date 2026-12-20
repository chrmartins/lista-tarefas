# API só com sessão e tarefas por conta

Card: TESTE-20
Base: 976ed893268c523e8196a2d6fc7d0fdbd5cb3895
Aprovação visual: não

## Contexto

O app já pede login na tela (spec 03), mas a API ainda responde a qualquer um e todos veem as mesmas tarefas.

## O que muda

- Guard de sessão global; livres só `health`, `cadastro` e `entrar`.
- `Todo.userId` (migração) e tarefas filtradas pela conta da sessão.
- A primeira conta herda as tarefas sem dono. Mural e Kanban já pedem sessão, mas só são separados na 05.

## Fora do escopo

Mural e Kanban por conta (spec 05). `userId` obrigatório (card futuro).

## Critérios de aceite

- **CA-1** Dada qualquer rota registrada na API, quando chamada sem sessão válida, então responde 401, menos `GET /api/health`, `POST /api/auth/cadastro` e `POST /api/auth/entrar`.
- **CA-2** Dadas as contas A e B com tarefas, quando cada uma lista (tudo ou por intervalo) e cria, então vê e grava só as próprias, mesmo que o corpo traga o `userId` da outra.
- **CA-3** Dadas tarefas das duas contas com o mesmo texto, quando A busca, então os itens e o `total` contam só as dela.
- **CA-4** Dada uma tarefa de B (ativa ou excluída), quando A tenta editar, excluir ou restaurar, então recebe o mesmo 404 de um id inexistente e a tarefa não muda.
- **CA-5** Dada uma conta nova num banco que já tem dono, quando lista as tarefas, então recebe a lista vazia.
- **CA-6** Dadas tarefas sem dono (inclusive as excluídas), quando a primeira conta é criada, então passam a ser dela na mesma transação do cadastro (cadastro que falha não herda nada), e nenhuma conta seguinte herda, também com dois primeiros cadastros ao mesmo tempo.
- **CA-7** Dado um banco com tarefas antes da migração, quando ela roda, então nenhuma linha se perde nem muda; sem conta, ficam sem dono; havendo conta, passam à mais antiga (acréscimo).
- **CA-8** Dado o banco fora do ar, quando chega um pedido com cookie, então responde 503 (não 401) e o cookie não é apagado (acréscimo).
- **CA-9** Dadas duas contas no navegador, quando a segunda abre o Dia e busca pelo título da tarefa da primeira, então não a vê.

## Decisões do desenvolvedor

- Recurso de outra conta responde 404; o usuário vem só da sessão; a primeira conta herda (card).

## Decisões tomadas sem consulta

- `userId` fica opcional no banco agora: o banco do dono já tem linhas e ainda não tem conta; obrigatório exigiria inventar um usuário na migração. A migração para `NOT NULL` fica para um card futuro.
- A migração também entrega as linhas à conta mais antiga, se houver: cobre quem se cadastrou depois da spec 01 e antes desta.
- Relação com `onDelete: Restrict` (o padrão do Prisma, `SetNull`, criaria linhas órfãs).
- Índice novo `[userId, plannedDate]`; o de `plannedDate` fica.
- A purga de excluídas vencidas continua global.
- Testes antigos: o preparo injeta o cookie de uma conta no app de teste; `banco-indisponivel.e2e-spec.ts` substitui o guard, para continuar conferindo o mesmo (entrada inválida 400 com o banco fora).
