## Commit
feat(kanban): quadro com raias e cartões, layout com barra lateral (TESTE-16)

Segundo domínio, o Kanban: quadro com raias editáveis e cartões, API própria e a migração 20261212150000_kanban.
Ações do quadro numa barra no topo; menu do cartão flutuante; movimento recusado refaz a busca do quadro.
Layout com cabeçalho e barra lateral (/tarefas e /kanban); o CSS compartilhado sai do todos.css para components/ e globals.css.

## PR
feat(kanban): quadro com raias e cartões, layout com barra lateral (TESTE-16)

**O que muda**
- Quadro Kanban: criar, renomear, reordenar e apagar raias (até 10; a última não pode ser apagada). As raias dividem a largura do quadro e rolam só quando não cabem.
- "+ Nova raia" e "+ Novo cartão" numa barra no topo, à direita do título. O diálogo do cartão ganha o campo "Raia".
- Cartões criados, editados e excluídos num diálogo (excluir pede confirmação); movidos por arrasto (mouse e toque) ou pelo menu ⋯ (Mover para, Subir, Descer). Itens que não se aplicam nas pontas (Subir, Descer, Mover para a esquerda/direita, Apagar raia na única) aparecem desabilitados: cor de desabilitado, cursor de bloqueio e contraste de 3:1.
- Movimento recusado: o cartão volta ao lugar e o quadro é buscado de novo quando a fila de movimentos esvazia. Dois movimentos seguidos terminam na ordem do último.
- Layout com cabeçalho e barra lateral: /tarefas e /kanban; abaixo de 768 px a barra vira gaveta.

**Provas**
110 critérios: 103 provados por teste e 7 visuais (2 aprovados, 5 para conferir). Tabelas em `specs/TESTE-16/*/evidencias.md` (186 linhas de teste). Lint e tipos verdes, o e2e inteiro (62) verde e o Vitest do web verde (351 testes, 42 arquivos).

Não provado: o toque foi simulado por CDP, nunca em aparelho real. O foco ao fechar o diálogo de novo cartão sem salvar não tem teste. A reversão simples de um movimento recusado, sem movimento posterior do cartão, só tem os testes antigos. O anel de foco do título "Kanban" ao apagar pelo teclado ninguém conferiu. "Apagar raia" na última de várias raias e o hover do item desabilitado (só em ponteiro fino) não têm teste.

**Conferir na tela**
- /tarefas: agenda em Dia, Semana e Mês contra a base (spec 01, CA-5).
- /kanban a 1280 px com 3 raias: esticadas até o "+ Novo cartão"; e a 375 px (spec 05, CA-15).
- Barra de ações a 375 px: abaixo do título, com os dois botões lado a lado e 44 px (spec 06, CA-17).
- Diálogo de novo cartão, cartão preenchido e excluir com confirmação, no desktop e em 375 px (spec 06, CA-12).
- Arrasto de cartão com o mouse: ficha, espaços tracejados e raia destacada (spec 09, CA-12).

**Antes de subir**
- Migração `apps/api/prisma/migrations/20261212150000_kanban`: cria Board, Lane e Card, sem tocar em Todo. Aplicar antes de subir a API: `pnpm db:up` (se o Postgres não estiver de pé) e `pnpm --filter @lista-tarefas/api exec prisma migrate deploy`.

**Decisões**
- Ações do quadro numa barra no topo, e não no pé de cada raia: um botão só, sempre à vista; "+ Novo cartão" pede a raia de destino. Motivo em `DESIGN.md` (Quadro Kanban).
- Raias esticadas, e não de largura fixa de 20rem: com poucas raias elas dividem o quadro; com muitas, o quadro rola.
- Menu do cartão e da raia com `position: fixed` (opção `floating` do `MenuButton`), só no Kanban: o quadro tem `overflow-x: auto`, que cortava o painel no último cartão. O menu da agenda não muda.
- Teste `agenda-consulta.test.tsx` (CA-6 da agenda) passou a fixar o relógio numa quarta; só o teste mudou, nenhum código de produção.
