## Commit

feat(kanban): cartão do Kanban em tela quase cheia, com tema claro e escuro (TESTE-17)

Diálogo do cartão em tela quase cheia: topo, descrição com a altura toda e rodapé fixos; Ctrl/Cmd+Enter salva.
Barra lateral, cabeçalho das raias e diálogo redesenhados sem bordas; menu Claro/Escuro/Sistema.
Sem mudança na API, contratos ou banco. Spec em specs/TESTE-17/.

Fora do commit: `specs/TESTE-18/` e `.vscode/` (não são deste card).

## PR

Cartão do Kanban em tela quase cheia, com tema claro e escuro (TESTE-17)

**O que muda**
- Cartão novo ou existente abre em tela quase cheia (margem de 24 px no desktop, tela inteira no celular): topo com título e raia, descrição ocupando a altura toda e rodapé fixo.
- A página atrás não rola com o cartão aberto. Esc, Cancelar, Fechar e clique na margem perguntam "Descartar alterações?" se houver texto digitado.
- Ctrl/Cmd+Enter salva o cartão.
- Ajustes de quadro pedidos pelo desenvolvedor: barra lateral com separador, cabeçalho das raias em faixa escura, diálogo e campos sem bordas, raia em pílula.
- Tema Claro, Escuro ou Sistema pelo menu (sem piscar ao carregar); "API: ok" fica só para leitor de tela.

**Provas**
- 14 critérios de comportamento provados por teste (23 linhas em `specs/TESTE-17/evidencias.md`); o visual (CA-15) foi aprovado pelo desenvolvedor.
- Não provado: CA-4 a 375 px não confere a rolagem da descrição nem que ela preenche a altura; CA-12 os limites de 201 e 50.001 caracteres valem só pelo `maxlength`; CA-14 prova que o Tab circula no diálogo, não a ordem exata; CA-6 foi lido no código e a jornada não foi rodada na revisão.

**Conferir na tela**
- localhost, `/kanban`: abrir um cartão com descrição longa a 1280 e 375 px, nos temas Claro e Escuro (menu de tema).

**Antes de subir**
- Rodar a jornada: `WEB_PORT=3100 API_PORT=3101 pnpm test:e2e jornada-kanban`.
- Sem migração, variável de ambiente ou ordem de deploy.

**Decisões**
- Campos sem borda são exceção ao contraste de borda 3:1, registrada no `DESIGN.md`; o foco mantém contorno de 2 px.
- O botão do rodapé passa de "Excluir" para "Excluir cartão"; a confirmação continua "Excluir este cartão?".

**Para depois**
- `apps/e2e/tests/jornada-tarefas.spec.ts` (linhas 37 e 50) usa `.last()` para achar as tarefas criadas; já existia na base.
- `apps/e2e/tests/acessibilidade.spec.ts` mede estilo computado no navegador (40 ocorrências na base); já existia.
