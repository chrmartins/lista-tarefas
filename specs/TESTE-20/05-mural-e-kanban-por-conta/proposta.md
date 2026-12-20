# Mural e Kanban por conta

Card: TESTE-20
Base: 976ed893268c523e8196a2d6fc7d0fdbd5cb3895
Aprovação visual: não

## Contexto

Falta separar os recados e os projetos, que ainda são de todos.

## O que muda

`Note.userId` e `Board.userId` (migração), filtros e regras por conta; raias e cartões pertencem à conta pelo projeto. Nenhuma tela muda.

## Fora do escopo

Compartilhar projeto entre contas; `userId` obrigatório.

## Critérios de aceite

- **CA-1** Dadas as contas A e B, quando cada uma lista, cria e reordena recados, então vê só os próprios, e a posição (0 a n-1) e a camada contam só os dela.
- **CA-2** Dado um recado de B (ativo ou excluído), quando A tenta editar, mover, excluir ou restaurar, então recebe 404 e o recado não muda.
- **CA-3** Dado que A tem um projeto, quando B lista, então não o vê, e pode criar outro com o mesmo nome; na mesma conta o nome repetido continua dando 409, ao criar e ao renomear.
- **CA-4** Dado um projeto de B, quando A tenta abrir, renomear, excluir ou criar raia nele, então recebe 404 e nada muda.
- **CA-5** Dada uma raia ou um cartão de B, quando A tenta renomear, mover, excluir a raia, criar, editar, mover ou excluir o cartão, então recebe 404 e nada muda.
- **CA-6** Dado um id de raia de B no corpo ou na consulta (destino ao mover um cartão de A, ou `moveCardsTo` ao apagar uma raia de A), quando A envia, então recebe 404 e nada muda nas duas contas.
- **CA-7** Dados recados e projetos sem dono, quando a primeira conta é criada, então passam a ser dela, com raias e cartões, junto com as tarefas; a conta seguinte não recebe nenhum.
- **CA-8** Dado um banco com recados e projetos antes da migração, quando ela roda, então nada se perde; sem conta, ficam sem dono; havendo conta, passam à mais antiga.
- **CA-9** Dada uma conta nova no navegador, quando abre o Kanban e o Mural depois que outra conta já criou um projeto e um recado, então vê "Crie seu primeiro projeto" e o mural vazio, e o endereço do projeto alheio mostra "Projeto não encontrado".

## Decisões do desenvolvedor

- Nome único de projeto, ordem e posições valem por conta; id alheio no corpo dá 404 (card).

## Decisões tomadas sem consulta

- Ver 04 (`userId` opcional, `Restrict`, preenchimento na migração).
- As travas consultivas continuam globais: o volume não justifica uma por conta.
- O nome único continua conferido no service (sem índice de expressão), agora com `userId` no `WHERE`.
- Os recados herdados no cadastro mudam só de dono (SQL direto): o `updatedAt` fica como estava.
- A purga de recados excluídos há mais de 60 s continua valendo para todas as contas: eles já não podem ser restaurados.
