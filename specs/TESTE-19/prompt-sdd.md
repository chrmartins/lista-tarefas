/sdd TESTE-19 — Projetos no Kanban (um quadro por projeto)

## Objetivo
Permitir trabalhar com mais de um projeto no Kanban: cada projeto tem o próprio quadro (raias e cartões), a pessoa troca de projeto com um clique, cria, renomeia e exclui projetos.

## O desenho já está aprovado
Parta do protótipo aprovado pelo dono em `specs/TESTE-19/prototipo/projetos.html` (abrir no navegador; é clicável). Não redesenhe: implemente o protótipo no app real, com os componentes, tokens e padrões que já existem (barra lateral, `MenuButton`, renomear e apagar da raia). Se algo do protótipo conflitar com o DESIGN.md ou com o código, pergunte antes de mudar.

## Comportamento esperado

### Lista de projetos na barra lateral
- Embaixo do item "Kanban" da barra lateral (`nav` "Principal"), uma lista recuada com os projetos em ordem de criação, cada um com o número de cartões à direita (em `--color-muted`), e no fim o botão fantasma "+ Novo projeto".
- O projeto aberto leva `aria-current="page"` e o mesmo bloco selecionado da página atual; o item "Kanban" continua marcado como seção ativa.
- A lista aparece sempre, em qualquer página (Tarefas, Kanban, Mural), para chegar a um projeto de qualquer lugar. No celular ela fica na gaveta, como o resto do menu, e escolher um projeto fecha a gaveta.
- Nome longo quebra em reticências numa linha, com o nome inteiro como nome acessível e `title`.

### Rotas
- Cada projeto tem o próprio endereço: `/kanban/<id>`. `/kanban` abre o primeiro projeto (redireciona) ou, sem projetos, mostra o estado vazio.
- Id inexistente ou de projeto excluído mostra "Projeto não encontrado" com o caminho para o primeiro projeto, sem quebrar a tela.
- Recarregar a página volta ao mesmo projeto.

### Cabeçalho do quadro
- O `h2` da página passa a ser o nome do projeto; "Kanban" aparece pequeno embaixo (`--color-muted`, `--type-small`), como a dica do Mural.
- Ao lado do nome, o botão ⋯ "Ações do projeto" (sempre à vista, também no toque) com "Renomear" e "Excluir projeto", nessa ordem.
- A barra "+ Nova raia" e "+ Novo cartão" continua igual, à direita, e passa a agir no projeto aberto.

### Criar projeto
- "+ Novo projeto" vira um campo na própria lista ("Nome do projeto", até 50 caracteres). Enter cria; Esc cancela e devolve o foco ao botão.
- Nome vazio mostra "Dê um nome ao projeto" e não envia. Nome repetido (sem diferenciar maiúsculas, ignorando espaços nas pontas) mostra "Já existe um projeto com esse nome" e não cria; a regra vale no servidor.
- O projeto novo nasce com as raias "A fazer", "Fazendo" e "Feito" e abre na hora (navega para `/kanban/<id>`), com o foco no título.

### Renomear
- No próprio título, igual à raia: o nome vira um campo com "Salvar" e "Cancelar" (Enter salva, Esc cancela, 50 caracteres; vazio ou repetido mostra o erro e não envia). Ao fechar, o foco volta ao ⋯. A lista da barra lateral atualiza junto.

### Excluir
- "Excluir projeto" abre uma confirmação inline abaixo do título (`alertdialog`, foco em "Cancelar", Esc cancela): "Excluir o projeto “X”?" e "Somem junto N raias e M cartões. Isso não pode ser desfeito.", com "Cancelar" e o botão destrutivo "Excluir projeto".
- Exclusão definitiva, sem Desfazer (decisão do dono): projeto, raias e cartões saem do banco.
- Depois de excluir, abre o projeto anterior da lista (ou o seguinte, se era o primeiro) e o foco vai ao título. Excluir o último projeto é permitido e leva ao estado vazio.
- Otimista na lista; se o servidor recusar, o projeto volta e um aviso `role="alert"` mostra o motivo.

### Estado vazio (nenhum projeto)
- No lugar do quadro: "Crie seu primeiro projeto", "Cada projeto tem o próprio quadro." e o botão "Novo projeto", que abre o campo da barra lateral com o foco nele. A barra do quadro (Nova raia, Novo cartão) não aparece.

### O que já existe continua igual
- Raias, cartões, arrasto, menus ⋯ e diálogo do cartão funcionam dentro do projeto aberto, sem mudança. "Mover para <raia>" e "Mover todos para" listam só raias do mesmo projeto.

## API e dados
- O modelo `Board` já existe (hoje há um só quadro, achado por `lockedBoardId`). Cada projeto é um `Board`: acrescente `name` (até 50) e `createdAt`, com nome único sem diferenciar maiúsculas (índice ou regra no service; decida e justifique). Migração commitada.
- A migração transforma o quadro atual no primeiro projeto, com o nome "Meu quadro", sem perder raias nem cartões (decisão do dono); prove no teste da migração (skill `migracao-prisma`).
- Endpoints: listar projetos (id, nome, total de raias e de cartões), criar, renomear e excluir; as rotas de raia e cartão passam a saber o projeto (por exemplo `/kanban/boards/:boardId/...`, ou conferindo que a raia/cartão pertence ao quadro). Decida e justifique o formato, mantendo um formato de resposta por endpoint.
- Mover cartão ou raia entre projetos é recusado no servidor (400/404), mesmo que o cliente peça.
- Excluir: `Card.lane` usa `onDelete: Restrict`, então a exclusão apaga cartões, raias e o quadro numa transação só.
- Criar projeto cria as três raias na mesma transação.
- Validação no service (nome vazio, longo, repetido; id inexistente 404); tipos em `@lista-tarefas/contracts`.

## Organização do código
- A lista de projetos e o estado vazio ficam no domínio `kanban` (subpasta nova, por exemplo `projetos/`); a barra lateral (`app/app-shell.tsx`) importa só pelo `index.ts` do domínio, seguindo `domains/estrutura.test.ts`.
- Rota dinâmica `app/kanban/[id]/page.tsx` (consulte `node_modules/next/dist/docs/` para params assíncronos desta versão).
- Atualize o `DESIGN.md` com as regras de projetos (cada uma com o porquê), incluindo a exclusão definitiva com contagem e o nome único.

## Testes (um por critério de aceite)
- API: criar (com as três raias), listar com contagens, renomear, nome vazio/longo/repetido, excluir apagando raias e cartões, id inexistente, mover cartão para raia de outro projeto recusado; migração mantendo o quadro atual como "Meu quadro".
- Web (Vitest): criar pelo campo (Enter, Esc, erros), renomear, confirmar e cancelar exclusão (texto com contagens, foco), estado vazio, projeto não encontrado.
- E2E (Playwright): criar dois projetos, trocar pela barra lateral e ver cada quadro com os próprios cartões; recarregar mantém o projeto; excluir com confirmação e cair no projeto anterior; excluir o último e ver o estado vazio; celular a 375 px escolhendo o projeto na gaveta.

## Fora deste card
Mover cartão entre projetos, arquivar projeto, reordenar projetos, cor ou ícone por projeto, modelos de raias diferentes, compartilhar projeto, busca entre projetos, Desfazer da exclusão.

## Antes de começar
Crie o branch `release/TESTE-19` a partir da `main` atualizada (com a marca Fluxo, PR #52).
