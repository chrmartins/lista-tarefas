## Mapa
- Tocar: `apps/web/src/components/ui/dialog.tsx` (novo), `apps/web/src/domains/kanban/cartao/{card-dialog.tsx,use-card-draft.ts,card-item.tsx}` (novos), `domains/kanban/quadro/lane.tsx` (botão e lista), `domains/kanban/dados/{kanban-api,use-board}.ts` (cartão: criar, editar, excluir), `kanban.css`, `domains/kanban/tests/cartoes-*.test.tsx`, `apps/web/vitest.setup.ts` (só se o jsdom não tiver `<dialog>`), `apps/e2e/tests/jornada-kanban.spec.ts`, `DESIGN.md`.
- Exemplo: `domains/todos/tarefa/{todo-discard-prompt,delete-confirm}.tsx` (foco, Esc, `alertdialog`), `domains/todos/tarefa/use-details-edit.ts` e `todo-draft.ts` (rascunho sujo, validação), `domains/todos/criar/use-new-todo-form.ts` (envio duplo), `domains/todos/dados/use-todo-actions.ts` (otimista com reversão), `components/ui/{button,input,textarea,alert}.tsx`.
- Testes atuais: `domains/todos/tests/detalhes-edicao.test.tsx`, `desfazer-exclusao.test.tsx`, `todos-race.test.tsx`; e os de quadro da 05.
- Docs do Next só se tocar `app/`; aqui não toca.
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Diálogo de base

- [x] 1.1 `components/ui/dialog.tsx` sobre `<dialog>` (`showModal`, `aria-labelledby`, Esc e clique no fundo viram `onRequestClose`, que o chamador pode barrar); estilo do fundo escurecido e do painel (tokens atuais)
- [x] 1.2 Teste do CA-10 (e2e, em `acessibilidade.spec.ts`: o jsdom não tem foco preso nem fundo inerte): Tab e Shift+Tab nunca vão ao quadro (só aos controles do diálogo ou à interface do navegador) e o ponto do botão do quadro não é mais do quadro — falhou sem a mudança (com `show()` no lugar de `showModal()`)

## 2. Dados

- [x] 2.1 `kanban-api.ts` e `use-board.ts`: `createCard`, `updateCard`, `deleteCard` otimistas (id temporário no criar), com reversão e mensagem de erro
- [x] 2.2 Teste do CA-8: componente, criar, editar e excluir com 400, 404 e falha de rede: o estado volta e `role="alert"` mostra a mensagem — falhou sem a mudança, em cada uma das três ações

## 3. Diálogo do cartão

- [x] 3.1 `use-card-draft.ts` e `card-dialog.tsx`: título, descrição, Salvar, Cancelar, descarte e (se existente) Excluir com confirmação; foco inicial no título; trava de envio duplo
- [x] 3.2 `card-item.tsx` e "Novo cartão" no `lane.tsx`; foco volta ao botão (novo) ou ao cartão (existente) ao fechar
- [x] 3.3 Teste do CA-1: componente, "Novo cartão" abre diálogo em branco com `role="dialog"`, nome e foco no título — falhou sem a mudança
- [x] 3.4 Teste do CA-2: componente, salvar cria no fim da raia certa (com mais de uma raia), na hora, e o foco volta ao botão da raia — falhou sem a mudança
- [x] 3.5 Teste do CA-3: componente, título vazio e só espaços não enviam; título e descrição aparados no corpo; descrição vazia some do corpo; `maxLength` 200 e 50.000 — falhou sem a mudança, em título e em descrição
- [x] 3.6 Teste do CA-4: componente, sem digitar nada: Cancelar, Esc e clique fora fecham sem `POST` e com o foco no botão — falhou sem a mudança, nos três caminhos
- [x] 3.7 Teste do CA-5: componente, novo e existente sujos: "Descartar alterações?" nos três caminhos, "Descartar" fecha, "Continuar editando" mantém os textos e o foco no campo — falhou sem a mudança, no novo e no existente
- [x] 3.8 Teste do CA-6: componente, clicar abre preenchido com o foco no título, editar e salvar muda o cartão e envia `PATCH`, foco volta ao cartão — falhou sem a mudança
- [x] 3.9 Teste do CA-7: componente, "Excluir" abre a confirmação com o foco em Cancelar; Excluir apaga e a contagem cai; Cancelar e Esc fecham só a confirmação — falhou sem a mudança, em cada caminho
- [x] 3.10 Teste do CA-9: componente, clique duplo e Enter duplo em "Salvar": um `POST` só — falhou sem a mudança

## 4. Jornada e e2e

- [x] 4.1 Teste do CA-1, CA-2, CA-4, CA-5, CA-6 e CA-7 (e2e): em `jornada-kanban.spec.ts`, passos "cria um cartão em A fazer", "recarrega e o cartão continua", "abre o cartão, edita e salva", "tenta fechar com texto digitado e descarta", "exclui o cartão com confirmação" (títulos `Cartão ${Date.now()}`, focando pelo `getByRole`) — falhou sem a mudança (visto falhar nos passos "cria um cartão" sem o retorno de foco, "tenta fechar" sem devolver o foco ao campo e "exclui" sem o Esc da confirmação; "recarrega" e "abre, edita e salva" não foram vistos falhar sozinhos)
- [x] 4.2 Teste do CA-11 (e2e): em `layout-navegacao.spec.ts`, 375 px, cartão com título de 200 letras sem espaço: a caixa do título não passa da caixa da raia (`boundingBox`) — falhou sem a mudança
- [x] 4.3 `DESIGN.md`: regras do diálogo do cartão (modal nativo, descarte, exclusão inline) com o motivo

## 5. Ajuste: erro do Kanban com estilo próprio
- [x] 5.1 Teste do CA-13: (a) Vitest: nenhum `.tsx` de `domains/kanban` usa classe `todo-*`; (b) e2e: abrir `/kanban` direto, provocar um erro de formulário (nome de raia vazio) e medir cor, borda e fundo do erro (iguais aos de `.todo-error`); só o item (a) falhou sem a mudança (mutação com `todo-error` de volta); o item (b) já passava antes, porque o CSS de `todos` carrega em todas as rotas — falhou sem a mudança
- [x] 5.2 Criar `.kanban-alert` em `kanban.css` (tokens `--color-danger`, `--color-danger-surface`, `--color-line`; sem hex) e trocar `todo-error` nos três usos (`card-dialog.tsx`, `kanban-board.tsx`, `new-lane-form.tsx`); a agenda não muda
- [x] 5.3 Rodar lint, tipos, Vitest do web e e2e (`WEB_PORT=3100 API_PORT=3101`); se a conta de hex do `css.test.ts` mudar, não afrouxar

## 6. Ajuste: botões numa barra no topo
- [x] 6.1 Testes de componente do CA-14, CA-15 e CA-16 (barra, ordem dos botões, nada no pé da raia nem coluna no fim; select "Raia" na ordem do quadro, primeira por padrão, cria no fim da raia escolhida; sem raias desabilitado com "Crie uma raia primeiro"; foco volta ao botão; limite de 10 com "Limite de 10 raias"), em `quadro-barra.test.tsx` — falhou sem a mudança (26 testes vermelhos antes da barra; o limite de 10 e o foco da "Nova raia" já tinham teste em `quadro-raias.test.tsx`, que seguem passando sem mudar; o teste "o diálogo de um cartão existente não tem o campo Raia" passava antes, só protege contra regressão)
- [x] 6.2 Teste e2e do CA-17 (375 px: barra abaixo do título, botões lado a lado, alvos ≥ 44 px) e do CA-14 a 1280 px (mesma linha do título, ordem), em `layout-navegacao.spec.ts` — falhou sem a mudança
- [x] 6.3 Implementar a barra e o campo "Raia"; remover o "Novo cartão" do pé da raia e a coluna do fim; "Nova raia" ancorado logo abaixo da barra; só tokens, estilo fantasma de hoje
- [x] 6.4 Atualizar testes antigos que usavam o "Novo cartão" da raia ou a coluna do fim (componente e e2e, sem afrouxar expectativa); a jornada cria um cartão escolhendo uma raia que não é a primeira
- [x] 6.5 Atualizar `DESIGN.md` (seção "Quadro Kanban"); rodar só os testes ligados (lint, tipos, Vitest do web, e2e do kanban). NÃO rodar a suíte inteira nem mexer no pr.md: o desenvolvedor vai ver a barra antes
