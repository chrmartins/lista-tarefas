# Evidências: Lista de projetos, rotas e cabeçalho do quadro

Rodada de revisão: 3

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/app/app-shell.test.tsx › "CA-1: três projetos viram três links entre" | provado |
| CA-2 | componente | apps/web/src/app/app-shell.test.tsx › "CA-2: em /kanban/2 só o projeto 2 e "Kanban" têm aria-current="page"" | provado |
| CA-3 | componente | apps/web/src/app/app-shell.test.tsx › "CA-3: se a lista falha mostra o aviso, o resto do menu segue e "Tentar de novo" traz os projetos" | provado |
| CA-3 | componente | apps/web/src/app/app-shell.test.tsx › "CA-3: em %s a lista de projetos está na barra lateral" | provado |
| CA-4 | componente | apps/web/src/app/app-shell.test.tsx › "CA-4: nome de 50 letras tem title e nome acessível com o nome inteiro" | provado |
| CA-5 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-5: escolher um projeto na gaveta abre /kanban/<id>, fecha a gaveta e devolve o foco ao botão do menu" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/projetos-quadro.test.tsx › "CA-6: /kanban com projetos abre o primeiro; sem projetos não redireciona" | provado |
| CA-6 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "abre o projeto pela barra lateral: o nome vira o título, "Kanban" fica embaixo e recarregar volta ao mesmo projeto" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/projetos-quadro.test.tsx › "CA-7: sem projetos mostra o convite e nenhum botão de raia ou cartão" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/projetos-quadro.test.tsx › "CA-8: projeto que o servidor não conhece (404) mostra "Projeto não encontrado" com o link ao primeiro projeto" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/projetos-rota.test.tsx › "CA-8: um id que não é número mostra "Projeto não encontrado" com o link ao primeiro projeto, sem chamar o quadro" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/projetos-quadro.test.tsx › "CA-8: sem nenhum projeto o link volta a /kanban" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/projetos-quadro.test.tsx › "CA-9: o h2 é o nome do projeto, "Kanban" aparece pequeno embaixo e o quadro é o do projeto" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/projetos-quadro.test.tsx › "CA-9: carregando e erro mantêm o cabeçalho com o nome do projeto" | provado |
| CA-10 | componente | apps/web/src/domains/kanban/tests/projetos-quadro.test.tsx › "CA-10: a nova raia vai para /boards/<id>/lanes" | provado |
| CA-10 | componente | apps/web/src/domains/kanban/tests/projetos-quadro.test.tsx › "CA-10: criar e apagar cartão pedem a lista de projetos de novo, para a contagem acompanhar" | provado |
| CA-11 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "troca de projeto pela barra lateral: cada quadro mostra os próprios cartões, o número na lista confere e recarregar fica no mesmo projeto" | provado |
| CA-12 | visual | localhost: qualquer página › barra lateral (projeto selecionado e sob o mouse), claro e escuro | conferir |

- CA-1: o nome do teste tem aspas e " e " dentro, que o `sdd-check` lê como dois testes; a célula traz só o começo do nome.
- CA-11: agora o passo espera a região "A fazer" de "Reforma" antes do `toHaveCount(0)` do cartão de "Viagem"; a contagem zero deixa de valer só durante o carregamento. Provado.
- CA-8 (lista vazia): o `json()` só resolve quando o teste libera a promessa, dentro de `act`, sem espera fixa; o link é conferido depois da lista vazia chegar. Antes da liberação o link também é `/kanban` (estado carregando), então a prova vale pelo estado final. Provado.
- Jornada CA-6/CA-9: a URL só confere `\d+` (não que é o primeiro projeto) e "Kanban" é buscado em todo o `main`; o que prova "primeiro" e "pequeno embaixo" são os testes de componente acima. O contraste da lista em `tema-claro.spec.ts` mede os três pares (selecionado, normal, contagem) com os dois projetos presentes: sólido. Lido só o registro; não refiz medições de CSS (a spec não é refatoração).

Veredito: APROVADO
